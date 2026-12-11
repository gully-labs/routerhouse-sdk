// Quote a swap on RouterHouse by Gully Core, build an UNSIGNED order and check a webhook signature.
// Go 1.22+, standard library only. Reads only: nothing here signs or sends, and no private key is ever needed.
//
//	go run .                      # 0.001 ETH -> USDC on Base
//	go run . solana               # 0.01 SOL -> USDC on Solana (mints instead of 0x addresses)
//	go run . all                  # one quote on every chain in Chains
//	go run . base 0xYourWallet    # also build the unsigned order for that wallet (approvals first when needed)
//	ROUTERHOUSE_API_KEY=... go run .
//
// The generated client in clients/go does the same calls with types.
package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"math"
	"math/big"
	"net/http"
	"net/url"
	"os"
	"sort"
	"strconv"
	"strings"
	"time"
)

var api = envOr("ROUTERHOUSE_API", "https://api.routerhouse.xyz")

const (
	native = "0x0000000000000000000000000000000000000000"
	sol    = "So11111111111111111111111111111111111111112"
)

// Pair is one small native-coin sale on a chain. ChainID is a number, or "solana" (then Sell and Buy are mints).
type Pair struct {
	Name, ChainID, Sell, Buy, Amount, Label, Symbol string
	Decimals                                        int
}

var Chains = []Pair{
	{"base", "8453", native, "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", "1000000000000000", "0.001 ETH", "USDC", 6},
	{"bnb", "56", native, "0x55d398326f99059fF775485246999027B3197955", "10000000000000000", "0.01 BNB", "USDT", 18},
	{"robinhood", "4663", native, "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168", "1000000000000000", "0.001 ETH", "USDG", 6},
	{"elysium", "99901", native, "0xb47c4C8F73F009CC0C0d3f92B388d13E293F0B65", "10000000000000000", "0.01 HYPE", "USDC", 6},
	{"solana", "solana", sol, "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", "10000000", "0.01 SOL", "USDC", 6},
}

func envOr(k, d string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return d
}

type Venue struct {
	Venue        string `json:"venue"`
	Name         string `json:"name"`
	OutAmount    string `json:"outAmount"`
	NetOutAmount string `json:"netOutAmount"` // out minus this route's network fee: the ranking basis
	Chosen       bool   `json:"chosen"`
}

type Tx struct {
	To    string `json:"to"`
	Data  string `json:"data"`
	Value string `json:"value"`
}

// Quote holds the fields this example prints. On Solana the route is RoutePlan and the least you get is
// OtherAmountThreshold; an order's Transaction is then a base64 string instead of an object.
type Quote struct {
	OutAmount            string `json:"outAmount"`
	MinOutAmount         string `json:"minOutAmount"`
	OtherAmountThreshold string `json:"otherAmountThreshold"`
	Route                struct {
		Venue string `json:"venue"`
	} `json:"route"`
	RoutePlan []map[string]any `json:"routePlan"`
	Venues    []Venue          `json:"venues"`
	Ranking   *struct {
		Basis string `json:"basis"`
		Text  string `json:"text"`
	} `json:"ranking"`
	FairPrice *struct {
		Verdict string `json:"verdict"`
		Text    string `json:"text"`
	} `json:"fairPrice"`
	Safety *struct {
		Summary     string `json:"summary"`
		SummaryText string `json:"summaryText"`
	} `json:"safety"`
	Tradable       *bool   `json:"tradable"`
	TradableReason *string `json:"tradableReason"`
	// only on /v1/order
	Approvals   []json.RawMessage `json:"approvals"`
	Transaction json.RawMessage   `json:"transaction"`
}

// APIError is a non-2xx answer: the API's own code (BUSY, RATE_LIMITED, NO_ROUTE, SLIPPAGE_TOO_HIGH,
// FAIR_PRICE_REFUSED, VENUE_NOT_AVAILABLE, INSUFFICIENT_BALANCE, ...), its message, and Retry-After when it sent one.
type APIError struct {
	Status     int
	Code       string
	Message    string
	RetryAfter time.Duration
}

func (e *APIError) Error() string { return e.Code + ": " + e.Message }

var sleep = time.Sleep

// get asks one path. 429 and 503 (RATE_LIMITED, BUSY, ...) are retried after Retry-After, at most twice.
func get(path string, out any) error {
	c := &http.Client{Timeout: 30 * time.Second}
	for attempt := 0; ; attempt++ {
		req, _ := http.NewRequest("GET", api+path, nil)
		req.Header.Set("accept", "application/json")
		if k := os.Getenv("ROUTERHOUSE_API_KEY"); k != "" {
			req.Header.Set("x-api-key", k)
		}
		r, err := c.Do(req)
		if err != nil {
			return err
		}
		if r.StatusCode == 200 {
			defer r.Body.Close()
			return json.NewDecoder(r.Body).Decode(out)
		}
		var body struct {
			Error struct {
				Code    string `json:"code"`
				Message string `json:"message"`
			} `json:"error"`
		}
		_ = json.NewDecoder(r.Body).Decode(&body)
		r.Body.Close()
		e := &APIError{Status: r.StatusCode, Code: body.Error.Code, Message: body.Error.Message}
		if e.Code == "" {
			e.Code = "HTTP_" + strconv.Itoa(r.StatusCode)
		}
		if s, err := strconv.ParseFloat(r.Header.Get("Retry-After"), 64); err == nil && s >= 0 {
			e.RetryAfter = time.Duration(s * float64(time.Second))
		}
		if (r.StatusCode == 429 || r.StatusCode == 503) && attempt < 2 && e.RetryAfter <= 10*time.Second {
			if e.RetryAfter > 0 {
				sleep(e.RetryAfter)
			} else {
				sleep(time.Duration(attempt+1) * time.Second)
			}
			continue
		}
		return e
	}
}

// Query builds the parameters of /v1/quote and /v1/order: mints on Solana, token addresses elsewhere.
func Query(chainID, sell, buy, amount, taker string) string {
	q := url.Values{"chainId": {chainID}, "amount": {amount}}
	if chainID == "solana" {
		q.Set("inputMint", sell)
		q.Set("outputMint", buy)
	} else {
		q.Set("inputToken", sell)
		q.Set("outputToken", buy)
	}
	if taker != "" {
		q.Set("taker", taker)
	}
	return q.Encode()
}

// GetQuote is an exact-input quote with every route compared.
func GetQuote(chainID, sell, buy, amount string) (*Quote, error) {
	var out Quote
	return &out, get("/v1/quote?"+Query(chainID, sell, buy, amount, ""), &out)
}

// GetOrder is the quote plus the transaction for taker to sign in their own wallet (EVM: approvals first when needed).
func GetOrder(chainID, sell, buy, amount, taker string) (*Quote, error) {
	var out Quote
	return &out, get("/v1/order?"+Query(chainID, sell, buy, amount, taker), &out)
}

func bigOf(s string) *big.Int {
	n, ok := new(big.Int).SetString(s, 10)
	if !ok {
		return new(big.Int)
	}
	return n
}

// RoutesAfterFee lists every route the router compared, most output after its network fee first.
func RoutesAfterFee(q *Quote) []Venue {
	rows := append([]Venue(nil), q.Venues...)
	for i := range rows {
		if rows[i].NetOutAmount == "" {
			rows[i].NetOutAmount = rows[i].OutAmount
		}
		if rows[i].Name == "" {
			rows[i].Name = rows[i].Venue
		}
	}
	sort.SliceStable(rows, func(a, b int) bool { return bigOf(rows[a].NetOutAmount).Cmp(bigOf(rows[b].NetOutAmount)) > 0 })
	return rows
}

// MinOut is the least you get: minOutAmount on EVM chains, otherAmountThreshold on Solana.
func MinOut(q *Quote) string {
	if q.MinOutAmount != "" {
		return q.MinOutAmount
	}
	return q.OtherAmountThreshold
}

// ShareLink unfurls as a card in chat apps and opens the swap for that coin (EVM chains).
func ShareLink(chainID, buy string) string {
	return api + "/s/swap?" + url.Values{"chain": {chainID}, "buy": {buy}}.Encode()
}

func units(raw string, decimals int) string {
	f, _ := new(big.Float).SetInt(bigOf(raw)).Float64()
	return strconv.FormatFloat(f/math.Pow10(decimals), 'f', 4, 64)
}

func cut(s string, n int) string {
	if len(s) > n {
		return s[:n]
	}
	return s
}

// VerifyWebhook checks RouterHouse-Signature: t=<unix>,v1=<hex HMAC-SHA256(secret, "<t>.<raw body>")>.
func VerifyWebhook(rawBody []byte, header, secret string, now time.Time) bool {
	parts := map[string]string{}
	for _, p := range strings.Split(header, ",") {
		if kv := strings.SplitN(strings.TrimSpace(p), "=", 2); len(kv) == 2 {
			parts[kv[0]] = kv[1]
		}
	}
	t, err := strconv.ParseInt(parts["t"], 10, 64)
	if err != nil || now.Unix()-t > 300 || t-now.Unix() > 300 {
		return false
	}
	m := hmac.New(sha256.New, []byte(secret))
	m.Write([]byte(fmt.Sprintf("%d.", t)))
	m.Write(rawBody)
	got, err := hex.DecodeString(parts["v1"])
	return err == nil && hmac.Equal(m.Sum(nil), got)
}

func show(p Pair, taker string) bool {
	q, err := GetQuote(p.ChainID, p.Sell, p.Buy, p.Amount)
	if err != nil {
		fmt.Printf("%s: no quote: %v\n", p.Name, err)
		return false
	}
	if p.ChainID == "solana" {
		legs := []string{}
		for _, l := range q.RoutePlan {
			if v, ok := l["venue"].(string); ok {
				legs = append(legs, v)
			} else if v, ok := l["label"].(string); ok {
				legs = append(legs, v)
			}
		}
		fmt.Printf("%s: %s -> %s %s via %s (at least %s)\n", p.Name, p.Label, units(q.OutAmount, p.Decimals), p.Symbol, strings.Join(legs, " + "), units(MinOut(q), p.Decimals))
	} else {
		fmt.Printf("%s: %s -> %s %s via %s (at least %s)\n", p.Name, p.Label, units(q.OutAmount, p.Decimals), p.Symbol, q.Route.Venue, units(MinOut(q), p.Decimals))
		// Routes are ranked on netOutAmount: amount out minus that route's network fee (ranking.text says so).
		for i, v := range RoutesAfterFee(q) {
			if i == 5 {
				break
			}
			mark := " "
			if v.Chosen {
				mark = "*"
			}
			fmt.Printf("  %s %s: %s %s after network fee\n", mark, v.Name, units(v.NetOutAmount, p.Decimals), p.Symbol)
		}
		if q.Ranking != nil {
			fmt.Println("  " + q.Ranking.Text)
		}
		if q.FairPrice != nil {
			fmt.Printf("  fair price: %s (%s)\n", q.FairPrice.Verdict, cut(q.FairPrice.Text, 110))
		}
		if q.Safety != nil {
			fmt.Printf("  checks: %s (%s)\n", q.Safety.Summary, cut(q.Safety.SummaryText, 110))
		}
		if q.Tradable != nil && !*q.Tradable && q.TradableReason != nil {
			fmt.Println("  not tradable: " + *q.TradableReason)
		}
		fmt.Println("  share: " + ShareLink(p.ChainID, p.Buy))
	}
	if taker == "" {
		return true
	}
	o, err := GetOrder(p.ChainID, p.Sell, p.Buy, p.Amount, taker)
	if err != nil {
		fmt.Printf("  no order: %v\n", err)
		return true
	}
	var tx Tx
	var b64 string
	switch {
	case json.Unmarshal(o.Transaction, &b64) == nil && b64 != "":
		fmt.Printf("  unsigned transaction for %s: %d base64 characters\n", taker, len(b64))
	case json.Unmarshal(o.Transaction, &tx) == nil && tx.To != "":
		fmt.Printf("  unsigned transaction for %s: to %s, value %s, %d bytes of data\n", taker, tx.To, tx.Value, len(tx.Data)/2-1)
	default:
		fmt.Printf("  %d approval step(s) first, then ask for the order again\n", len(o.Approvals))
	}
	return true
}

func main() {
	which, taker := "base", ""
	if len(os.Args) > 1 {
		which = os.Args[1]
	}
	if len(os.Args) > 2 {
		taker = os.Args[2]
	}
	ok, found := true, false
	for _, p := range Chains {
		if which == "all" || which == p.Name {
			found = true
			ok = show(p, taker) && ok
		}
	}
	if !found {
		fmt.Fprintln(os.Stderr, "unknown chain "+which+": use base, bnb, robinhood, elysium, solana or all")
		os.Exit(2)
	}
	if !ok {
		os.Exit(1)
	}
}
