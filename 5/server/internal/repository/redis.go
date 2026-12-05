package repository

import (
	"context"
	"encoding/json"
	"github.com/redis/go-redis/v9"
	"time"
	"uni-js/market/internal/domain"
)

type Redis struct{ Client *redis.Client }

func (r Redis) Get(ctx context.Context, key string) (domain.Snapshot, error) {
	var item domain.Snapshot
	raw, err := r.Client.Get(ctx, "snapshot:"+key).Bytes()
	if err != nil {
		return item, err
	}
	err = json.Unmarshal(raw, &item)
	return item, err
}
func (r Redis) Put(ctx context.Context, key string, item domain.Snapshot, ttl time.Duration) error {
	raw, err := json.Marshal(item)
	if err != nil {
		return err
	}
	return r.Client.Set(ctx, "snapshot:"+key, raw, ttl).Err()
}
func (r Redis) Paused(ctx context.Context) bool { return r.Client.Exists(ctx, "pause").Val() > 0 }
func (r Redis) Pause(ctx context.Context, delay time.Duration) error {
	return r.Client.Set(ctx, "pause", 1, delay).Err()
}
