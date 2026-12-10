package main

import (
	"encoding/json"
	"os"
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

func TestLive(t *testing.T) {
	if os.Getenv("LIVE") == "" {
		t.Skip("set LIVE=1")
	}
	q, err := GetQuote(8453, "0x0000000000000000000000000000000000000000", "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", "1000000000000000")
	if err != nil || len(q.Venues) == 0 {
		t.Fatal(err)
	}
}
