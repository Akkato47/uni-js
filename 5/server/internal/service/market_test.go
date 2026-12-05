package service

import (
	"context"
	"encoding/json"
	"errors"
	"testing"
	"time"
	"uni-js/market/internal/domain"
	"uni-js/market/internal/platform/coingecko"
)

type memoryStore struct {
	items  map[string]domain.Snapshot
	paused bool
}

func (m *memoryStore) Get(ctx context.Context, key string) (domain.Snapshot, error) {
	s, ok := m.items[key]
	if !ok {
		return s, errors.New("missing")
	}
	return s, nil
}
func (m *memoryStore) Put(ctx context.Context, key string, s domain.Snapshot, ttl time.Duration) error {
	m.items[key] = s
	return nil
}
func (m *memoryStore) Latest(ctx context.Context, key string) (domain.Snapshot, error) {
	return m.Get(ctx, key)
}
func (m *memoryStore) Save(ctx context.Context, key string, s domain.Snapshot) error {
	m.items[key] = s
	return nil
}
func (m *memoryStore) Paused(context.Context) bool                { return m.paused }
func (m *memoryStore) Pause(context.Context, time.Duration) error { m.paused = true; return nil }

type fakeSource struct {
	calls int
	err   error
}

func (s *fakeSource) Fetch(context.Context, string) (domain.Snapshot, error) {
	s.calls++
	return domain.Snapshot{Data: json.RawMessage("[]"), Updated: time.Now()}, s.err
}
func TestFreshCacheAndFallback(t *testing.T) {
	cache := &memoryStore{items: map[string]domain.Snapshot{}}
	history := &memoryStore{items: map[string]domain.Snapshot{}}
	source := &fakeSource{}
	market := Market{Source: source, Cache: cache, History: history}
	r := domain.Resource{Path: "market", TTL: time.Minute}
	first, err := market.Load(r)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := market.Load(r); err != nil || source.calls != 1 {
		t.Fatalf("cache miss: %v, %d calls", err, source.calls)
	}
	delete(cache.items, r.Path)
	source.err = coingecko.RateLimit{Delay: time.Minute}
	stale, err := market.Load(r)
	if err != nil || stale.Warning == "" || !stale.Updated.Equal(first.Updated) {
		t.Fatalf("expected prior timestamp and warning: %+v, %v", stale, err)
	}
	if _, err := market.Load(domain.Resource{Path: "global"}); !errors.Is(err, domain.ErrRateLimited) || source.calls != 2 || !cache.paused {
		t.Fatal("cooldown did not protect other resources")
	}
}
