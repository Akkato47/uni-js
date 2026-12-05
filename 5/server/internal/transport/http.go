package transport

import (
	"encoding/json"
	"errors"
	"net/http"
	"regexp"
	"strings"
	"time"
	"uni-js/market/internal/domain"
	"uni-js/market/internal/service"
)

var coinID = regexp.MustCompile("^[a-z0-9][a-z0-9_-]{0,119}$")

func resolve(path, days string) (domain.Resource, bool) {
	switch path {
	case "market":
		return domain.Resource{Path: "/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1", TTL: 45 * time.Second}, true
	case "global":
		return domain.Resource{Path: "/global", TTL: 5 * time.Minute}, true
	}
	kind, id, ok := strings.Cut(path, "/")
	if !ok || !coinID.MatchString(id) {
		return domain.Resource{}, false
	}
	switch kind {
	case "coin":
		return domain.Resource{Path: "/coins/markets?vs_currency=usd&ids=" + id, TTL: 45 * time.Second}, true
	case "quote":
		return domain.Resource{Path: "/simple/price?ids=" + id + "&vs_currencies=usd,eur,btc", TTL: 45 * time.Second}, true
	case "history", "candles":
		switch days {
		case "1", "7", "30", "365":
			if kind == "candles" {
				return domain.Resource{Path: "/coins/" + id + "/ohlc?vs_currency=usd&days=" + days, TTL: 15 * time.Minute}, true
			}
			return domain.Resource{Path: "/coins/" + id + "/market_chart?vs_currency=usd&days=" + days, TTL: 5 * time.Minute}, true
		}
	}
	return domain.Resource{}, false
}
func NewHandler(market *service.Market) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/", func(w http.ResponseWriter, r *http.Request) {
		route, ok := resolve(strings.TrimPrefix(r.URL.Path, "/api/"), r.URL.Query().Get("days"))
		if !ok {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Cache-Control", "no-store")
		item, err := market.Load(route)
		if err != nil {
			if errors.Is(err, domain.ErrRateLimited) {
				http.Error(w, domain.ErrRateLimited.Error(), 429)
			} else {
				http.Error(w, "Не удалось получить данные CoinGecko.", 502)
			}
			return
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(item)
	})
	return mux
}
