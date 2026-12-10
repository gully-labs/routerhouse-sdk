// Quote a swap on RouterHouse by Gully Core and check a webhook signature. Go 1.22+, standard library only.
//
//	go run .                      # quotes 0.001 ETH -> USDC on Base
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
	"net/http"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"
)

var api = envOr("ROUTERHOUSE_API", "https://api.routerhouse.xyz")

func envOr(k, d string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return d
}

type Quote struct {
	OutAmount string `json:"outAmount"`
	Route     struct {
		Venue string `json:"venue"`
	} `json:"route"`
	Venues []struct {
		Name         string `json:"name"`
		OutAmount    string `json:"outAmount"`
		NetOutAmount string `json:"netOutAmount"` // out minus this route's network fee: the ranking basis
		Chosen       bool   `json:"chosen"`
	} `json:"venues"`
	Ranking *struct {
		Basis string `json:"basis"`
		Text  string `json:"text"`
	} `json:"ranking"`
}

func GetQuote(chainID int, sell, buy, amount string) (*Quote, error) {
	q := url.Values{"chainId": {strconv.Itoa(chainID)}, "inputToken": {sell}, "outputToken": {buy}, "amount": {amount}}
	req, _ := http.NewRequest("GET", api+"/v1/quote?"+q.Encode(), nil)
	req.Header.Set("accept", "application/json")
	if k := os.Getenv("ROUTERHOUSE_API_KEY"); k != "" {
		req.Header.Set("x-api-key", k)
	}
	c := &http.Client{Timeout: 30 * time.Second}
	r, err := c.Do(req)
	if err != nil {
		return nil, err
	}
	defer r.Body.Close()
	if r.StatusCode != 200 {
		return nil, fmt.Errorf("HTTP %d", r.StatusCode)
	}
	var out Quote
	return &out, json.NewDecoder(r.Body).Decode(&out)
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

func main() {
	q, err := GetQuote(8453, "0x0000000000000000000000000000000000000000", "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", "1000000000000000")
	if err != nil {
		fmt.Fprintln(os.Stderr, "quote:", err)
		os.Exit(1)
	}
	fmt.Printf("0.001 ETH -> %s USDC (smallest unit) via %s\n", q.OutAmount, q.Route.Venue)
	for i, v := range q.Venues {
		if i == 5 {
			break
		}
		net := v.NetOutAmount
		if net == "" {
			net = v.OutAmount
		}
		fmt.Printf("  chosen=%v %s: %s after network fee\n", v.Chosen, v.Name, net)
	}
	if q.Ranking != nil {
		fmt.Println(q.Ranking.Text)
	}
}
