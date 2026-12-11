// Hand-written (not generated): error kinds, order issues and token search for the RouterHouse Go client.

package routerhouse

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"strconv"
	"strings"
)

// Kinds of answers. Every *Error matches one of these with errors.Is (for example errors.Is(err, ErrRateLimited)), so
// a whole kind can be handled at once; err.(*Error).Code still holds the API's exact code.
var (
	ErrRateLimited         = errors.New("routerhouse: rate limited")
	ErrBusy                = errors.New("routerhouse: busy")
	ErrAuth                = errors.New("routerhouse: key missing, wrong or not allowed")
	ErrBadRequest          = errors.New("routerhouse: bad request")
	ErrNoRoute             = errors.New("routerhouse: no route")
	ErrPriceRefused        = errors.New("routerhouse: price refused")
	ErrStockClosed         = errors.New("routerhouse: stock order not open now")
	ErrInsufficientBalance = errors.New("routerhouse: not enough of the input token")
	ErrInsufficientGas     = errors.New("routerhouse: not enough native coin for the network fee")
	ErrNotFound            = errors.New("routerhouse: not found")
	ErrUpstream            = errors.New("routerhouse: a dependency did not answer")
	ErrNetwork             = errors.New("routerhouse: network failure or timeout")
	ErrNotOpenYet          = errors.New("routerhouse: not open yet")
	ErrPaymentRequired     = errors.New("routerhouse: payment required")
)

// ErrorKinds maps every code the API names to its kind. A code not listed here matches no kind.
var ErrorKinds = buildErrorKinds()

func buildErrorKinds() map[string]error {
	m := map[string]error{}
	add := func(kind error, codes ...string) {
		for _, c := range codes {
			m[c] = kind
		}
	}
	add(ErrRateLimited, "RATE_LIMITED")
	add(ErrBusy, "BUSY")
	add(ErrAuth, "INVALID_KEY", "KEY_REQUIRED", "ORIGIN_NOT_ALLOWED", "SERVER_ONLY")
	add(ErrBadRequest, "BAD_REQUEST", "METHOD_NOT_ALLOWED", "SLIPPAGE_TOO_HIGH", "APPROVAL_REQUIRED", "TOO_MANY_ALERTS", "TOO_MANY_FOLLOWS",
		"TOO_MANY_WALLETS", "TOO_MANY_ENDPOINTS", "DUPLICATE_ENDPOINT", "ALERTS_OFF", "FOLLOWS_OFF", "XCHAIN_OVER_LIMIT", "XCHAIN_HYPE_ONLY",
		"XCHAIN_ASSET_NOT_ACCEPTED", "XCHAIN_AMOUNT_TOO_SMALL", "XCHAIN_LEG_REFUSED")
	add(ErrNoRoute, "NO_ROUTE", "VENUE_NOT_AVAILABLE", "VENUE_FILTER_NOT_BUILDABLE", "NO_STOCKS", "NO_PRICE")
	add(ErrPriceRefused, "FAIR_PRICE_REFUSED", "PRICE_IMPACT_TOO_HIGH", "XCHAIN_PRICE_STALE", "XCHAIN_PRICE_UNAVAILABLE")
	add(ErrStockClosed, "STOCK_TRADING_CLOSED", "MARKET_CLOSED", "STOCK_EXCLUDED", "STOCK_CHECK_UNAVAILABLE")
	add(ErrInsufficientBalance, "INSUFFICIENT_BALANCE")
	add(ErrInsufficientGas, "INSUFFICIENT_GAS")
	add(ErrNotFound, "NOT_FOUND", "TOKEN_NOT_FOUND", "UNSUPPORTED_CHAIN")
	add(ErrUpstream, "UPSTREAM_UNAVAILABLE", "UPSTREAM_ERROR", "RPC_UNAVAILABLE", "KEYCHECK_DOWN", "STATE_UNREADABLE", "SIMULATION_FAILED",
		"XCHAIN_FEE_UNKNOWN", "INTERNAL")
	add(ErrNetwork, "NETWORK", "TIMEOUT")
	add(ErrNotOpenYet, "NOT_OPEN_YET", "NOT_SUPPORTED_YET", "XCHAIN_NOT_DEPLOYED")
	add(ErrPaymentRequired, "PAYMENT")
	return m
}

// Is reports whether the error's code belongs to the kind target (errors.Is(err, routerhouse.ErrRateLimited)).
func (e *Error) Is(target error) bool {
	k, ok := ErrorKinds[e.Code]
	return ok && k == target
}

// OrderIssue is one shortfall RouterHouse found for the taker: not enough of the input token ("balance") or of the
// native coin for the network fee ("gas"). Amounts are base units.
type OrderIssue struct {
	Kind    string `json:"-"`
	Token   string `json:"token"`
	Have    string `json:"have"`
	Need    string `json:"need"`
	Message string `json:"message,omitempty"`
}

// OrderIssues reads the issues of an order answer (GetOrder). Empty when RouterHouse found none or did not check.
func OrderIssues(order json.RawMessage) ([]OrderIssue, error) {
	var o struct {
		Issues *struct {
			Balance *OrderIssue `json:"balance"`
			Gas     *OrderIssue `json:"gas"`
		} `json:"issues"`
	}
	if err := json.Unmarshal(order, &o); err != nil {
		return nil, err
	}
	var out []OrderIssue
	if o.Issues != nil && o.Issues.Balance != nil {
		x := *o.Issues.Balance
		x.Kind = "balance"
		out = append(out, x)
	}
	if o.Issues != nil && o.Issues.Gas != nil {
		x := *o.Issues.Gas
		x.Kind = "gas"
		out = append(out, x)
	}
	return out, nil
}

// CheckOrderIssues returns an *Error (INSUFFICIENT_BALANCE or INSUFFICIENT_GAS) for the first shortfall of the order,
// nil when there is none. Nothing is signed either way.
func CheckOrderIssues(order json.RawMessage) error {
	issues, err := OrderIssues(order)
	if err != nil {
		return err
	}
	for _, x := range issues {
		code := "INSUFFICIENT_BALANCE"
		if x.Kind == "gas" {
			code = "INSUFFICIENT_GAS"
		}
		msg := x.Message
		if msg == "" {
			msg = fmt.Sprintf("not enough %s: the wallet holds %s, it needs %s (base units)", x.Token, x.Have, x.Need)
		}
		return &Error{Code: code, Message: msg}
	}
	return nil
}

// TokenSearchNotOpenYet is the message of the NOT_OPEN_YET error SearchTokens returns while the API lacks the route.
const TokenSearchNotOpenYet = "Token search by name or symbol is not open yet on RouterHouse (GET /v1/tokens/search). Pass the token address, or use GetTokenFacts for one address."

// SearchTokens finds tokens on one chain whose name or symbol matches q, ranked by pool liquidity (limit 0 = the API
// default). NOT OPEN YET: until the API serves GET /v1/tokens/search it returns an *Error with Code "NOT_OPEN_YET"
// (errors.Is(err, ErrNotOpenYet)). Hand-written until the spec lists the route; the generated method replaces it then.
func (c *Client) SearchTokens(ctx context.Context, chainID string, q string, limit int) (*json.RawMessage, error) {
	v := url.Values{}
	v.Set("chainId", chainID)
	v.Set("q", strings.TrimSpace(q))
	if limit > 0 {
		v.Set("limit", strconv.Itoa(limit))
	}
	var out json.RawMessage
	if err := c.do(ctx, http.MethodGet, "/v1/tokens/search", v, nil, &out); err != nil {
		var e *Error
		if errors.As(err, &e) && (e.Status == 404 || e.Code == "NOT_FOUND" || e.Code == "NOT_OPEN" || e.Code == "NOT_SUPPORTED_YET") {
			return nil, &Error{Status: e.Status, Code: "NOT_OPEN_YET", Message: TokenSearchNotOpenYet + " The API answered: " + e.Code}
		}
		return nil, err
	}
	return &out, nil
}
