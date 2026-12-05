package coingecko

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"time"
	"uni-js/market/internal/domain"
)

type Client struct {
	HTTP    *http.Client
	DemoKey string
}
type RateLimit struct{ Delay time.Duration }

func (e RateLimit) Error() string { return domain.ErrRateLimited.Error() }
func (e RateLimit) Unwrap() error { return domain.ErrRateLimited }
func retryDelay(value string, now time.Time) time.Duration {
	if n, err := strconv.Atoi(value); err == nil && n > 0 && n <= 86400 {
		return time.Duration(n) * time.Second
	}
	if t, err := http.ParseTime(value); err == nil && t.After(now) {
		return t.Sub(now)
	}
	return time.Minute
}
func (c Client) Fetch(ctx context.Context, path string) (domain.Snapshot, error) {
	req, err := http.NewRequestWithContext(ctx, "GET", "https://api.coingecko.com/api/v3"+path, nil)
	if err != nil {
		return domain.Snapshot{}, err
	}
	if key := c.DemoKey; key != "" {
		req.Header.Set("x-cg-demo-api-key", key)
	}
	res, err := c.HTTP.Do(req)
	if err != nil {
		return domain.Snapshot{}, err
	}
	defer res.Body.Close()
	if res.StatusCode == 429 {
		delay := retryDelay(res.Header.Get("Retry-After"), time.Now())
		return domain.Snapshot{}, RateLimit{Delay: delay}
	}
	if res.StatusCode != 200 {
		return domain.Snapshot{}, fmt.Errorf("CoinGecko HTTP %d", res.StatusCode)
	}
	data, err := io.ReadAll(io.LimitReader(res.Body, 6<<20))
	if err != nil || !json.Valid(data) {
		return domain.Snapshot{}, errors.New("invalid CoinGecko response")
	}
	return domain.Snapshot{Data: data, Updated: time.Now().UTC()}, nil
}
