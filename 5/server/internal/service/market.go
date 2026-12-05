package service

import (
	"context"
	"errors"
	"golang.org/x/sync/singleflight"
	"log"
	"sync"
	"time"
	"uni-js/market/internal/domain"
	"uni-js/market/internal/platform/coingecko"
)

type Source interface {
	Fetch(context.Context, string) (domain.Snapshot, error)
}
type Cache interface {
	Get(context.Context, string) (domain.Snapshot, error)
	Put(context.Context, string, domain.Snapshot, time.Duration) error
	Paused(context.Context) bool
	Pause(context.Context, time.Duration) error
}
type Repository interface {
	Latest(context.Context, string) (domain.Snapshot, error)
	Save(context.Context, string, domain.Snapshot) error
}
type Market struct {
	Source  Source
	Cache   Cache
	History Repository
	group   singleflight.Group
	mu      sync.Mutex
	resume  time.Time
}

func (m *Market) Load(r domain.Resource) (domain.Snapshot, error) {
	result, err, _ := m.group.Do(r.Path, func() (any, error) {
		ctx, cancel := context.WithTimeout(context.Background(), 18*time.Second)
		defer cancel()
		if item, err := m.Cache.Get(ctx, r.Path); err == nil {
			return item, nil
		}
		fresh, err := m.fetch(ctx, r.Path)
		if err != nil {
			log.Printf("fetch %s: %v", r.Path, err)
			previous, dbErr := m.History.Latest(ctx, r.Path)
			if dbErr != nil {
				return nil, err
			}
			previous.Warning = "Нет связи с CoinGecko."
			if errors.Is(err, domain.ErrRateLimited) {
				previous.Warning = err.Error()
			}
			return previous, nil
		}
		if err := m.History.Save(ctx, r.Path, fresh); err != nil {
			log.Printf("save snapshot: %v", err)
		}
		if err := m.Cache.Put(ctx, r.Path, fresh, r.TTL); err != nil {
			log.Printf("cache snapshot: %v", err)
		}
		return fresh, nil
	})
	if err != nil {
		return domain.Snapshot{}, err
	}
	return result.(domain.Snapshot), nil
}
func (m *Market) fetch(ctx context.Context, path string) (domain.Snapshot, error) {
	m.mu.Lock()
	paused := time.Now().Before(m.resume)
	m.mu.Unlock()
	if paused || m.Cache.Paused(ctx) {
		return domain.Snapshot{}, domain.ErrRateLimited
	}
	item, err := m.Source.Fetch(ctx, path)
	var limit coingecko.RateLimit
	if errors.As(err, &limit) {
		m.mu.Lock()
		m.resume = time.Now().Add(limit.Delay)
		m.mu.Unlock()
		if e := m.Cache.Pause(ctx, limit.Delay); e != nil {
			log.Print(e)
		}
	}
	return item, err
}
