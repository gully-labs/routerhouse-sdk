package main

import (
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"
)

func TestVector(t *testing.T) {
	b, err := os.ReadFile("../fixtures/webhook.json")
	if err != nil {
		t.Fatal(err)
	}
	var fx struct {
		Secret, Body, Header string
		T                    int64
	}
	if err := json.Unmarshal(b, &fx); err != nil {
		t.Fatal(err)
	}
	now := time.Unix(fx.T+10, 0)
	if !VerifyWebhook([]byte(fx.Body), fx.Header, fx.Secret, now) {
		t.Fatal("vector should pass")
	}
	if VerifyWebhook([]byte(fx.Body+" "), fx.Header, fx.Secret, now) {
		t.Fatal("changed body should fail")
	}
	if VerifyWebhook([]byte(fx.Body), fx.Header, fx.Secret, time.Unix(fx.T+301, 0)) {
		t.Fatal("old timestamp should fail")
	}
}

func TestRoutesSortedAfterNetworkFee(t *testing.T) {
	q := &Quote{Venues: []Venue{{Name: "B", OutAmount: "11", NetOutAmount: "7"}, {Name: "A", OutAmount: "10", NetOutAmount: "9", Chosen: true}, {Venue: "C", OutAmount: "8"}}}
	r := RoutesAfterFee(q)
	if r[0].Name != "A" || r[1].Name != "C" || r[2].Name != "B" || r[1].NetOutAmount != "8" {
		t.Fatalf("%+v", r)
	}
}

func TestQuerySolanaUsesMints(t *testing.T) {
	s := Query("solana", sol, "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", "10000000", "")
	if !strings.Contains(s, "chainId=solana") || !strings.Contains(s, "inputMint=So1111") || !strings.Contains(s, "outputMint=EPjF") || strings.Contains(s, "inputToken") {
		t.Fatal(s)
	}
	e := Query("8453", native, "0xabc", "5", "0xdef")
	if !strings.Contains(e, "inputToken=0x0000") || !strings.Contains(e, "outputToken=0xabc") || !strings.Contains(e, "taker=0xdef") {
		t.Fatal(e)
	}
	if MinOut(&Quote{OtherAmountThreshold: "5"}) != "5" || MinOut(&Quote{MinOutAmount: "6"}) != "6" {
		t.Fatal("MinOut")
	}
	if !strings.HasSuffix(ShareLink("8453", "0xabc"), "/s/swap?buy=0xabc&chain=8453") {
		t.Fatal(ShareLink("8453", "0xabc"))
	}
}

func TestBusyIsRetriedAndErrorsCarryTheCode(t *testing.T) {
	calls := 0
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls++
		w.Header().Set("content-type", "application/json")
		switch {
		case strings.Contains(r.URL.RawQuery, "amount=1") && calls == 1:
			w.Header().Set("Retry-After", "3")
			w.WriteHeader(503)
			w.Write([]byte(`{"error":{"code":"BUSY","message":"busy"}}`))
		case strings.Contains(r.URL.RawQuery, "amount=2"):
			w.WriteHeader(422)
			w.Write([]byte(`{"error":{"code":"SLIPPAGE_TOO_HIGH","message":"at most 1000"}}`))
		default:
			w.Write([]byte(`{"outAmount":"42","route":{"venue":"A"},"venues":[]}`))
		}
	}))
	defer srv.Close()
	oldAPI, oldSleep := api, sleep
	defer func() { api, sleep = oldAPI, oldSleep }()
	api = srv.URL
	var slept []time.Duration
	sleep = func(d time.Duration) { slept = append(slept, d) }

	q, err := GetQuote("8453", native, "0xabc", "1")
	if err != nil || q.OutAmount != "42" || len(slept) != 1 || slept[0] != 3*time.Second {
		t.Fatalf("%v %+v %v", err, q, slept)
	}
	_, err = GetQuote("8453", native, "0xabc", "2")
	var ae *APIError
	if !errors.As(err, &ae) || ae.Status != 422 || ae.Code != "SLIPPAGE_TOO_HIGH" {
		t.Fatalf("%v", err)
	}
}

func TestLive(t *testing.T) {
	if os.Getenv("LIVE") == "" {
		t.Skip("set LIVE=1")
	}
	for _, p := range Chains {
		if p.Name != "base" && p.Name != "solana" {
			continue
		}
		q, err := GetQuote(p.ChainID, p.Sell, p.Buy, p.Amount)
		if err != nil || q.OutAmount == "" || q.OutAmount == "0" {
			t.Fatalf("%s: %v %+v", p.Name, err, q)
		}
		if p.Name == "base" && (len(q.Venues) == 0 || q.Venues[0].NetOutAmount == "") {
			t.Fatalf("base: no venue comparison with netOutAmount: %+v", q.Venues)
		}
	}
}
