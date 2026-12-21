package main

import (
	"bytes"
	"regexp"
	"strconv"
	"strings"
)

// Result is one release, in the field names Jackett uses, so Lampa's own
// parser and the plugin read it without any adapter.
type Result struct {
	Title        string `json:"Title"`
	Tracker      string `json:"Tracker"`
	Size         num    `json:"Size"`
	Seeders      num    `json:"Seeders"`
	Peers        num    `json:"Peers"`
	MagnetUri    string `json:"MagnetUri,omitempty"`
	Link         string `json:"Link,omitempty"`
	InfoHash     string `json:"InfoHash,omitempty"`
	PublishDate  string `json:"PublishDate,omitempty"`
	CategoryDesc string `json:"CategoryDesc,omitempty"`
}

// num reads numbers that indexers send as ints, floats, strings or null.
type num int64

func (n *num) UnmarshalJSON(b []byte) error {
	b = bytes.Trim(b, `"`)
	if len(b) == 0 || string(b) == "null" {
		*n = 0
		return nil
	}
	f, err := strconv.ParseFloat(string(b), 64)
	if err != nil {
		*n = 0
		return nil
	}
	*n = num(f)
	return nil
}

func (n num) MarshalJSON() ([]byte, error) {
	return []byte(strconv.FormatInt(int64(n), 10)), nil
}

var btih = regexp.MustCompile(`(?i)btih:([a-z0-9]{32,40})`)

// key identifies a release across sources: infohash first.
func (r Result) key() string {
	if r.InfoHash != "" {
		return strings.ToLower(r.InfoHash)
	}
	if m := btih.FindStringSubmatch(r.MagnetUri); m != nil {
		return strings.ToLower(m[1])
	}
	if r.MagnetUri != "" {
		return r.MagnetUri
	}
	return r.Title + "|" + strconv.FormatInt(int64(r.Size), 10)
}

var sizeRe = regexp.MustCompile(`(?i)([\d.,]+)\s*([kmgtкмгт])?`)

// parseSize reads "706.17 MB", "1,5 GiB" or "2 ГБ" as bytes.
func parseSize(s string) int64 {
	m := sizeRe.FindStringSubmatch(s)
	if m == nil {
		return 0
	}
	f, err := strconv.ParseFloat(strings.ReplaceAll(m[1], ",", "."), 64)
	if err != nil {
		return 0
	}
	pow := map[string]int{"k": 1, "к": 1, "m": 2, "м": 2, "g": 3, "г": 3, "t": 4, "т": 4}[strings.ToLower(m[2])]
	for i := 0; i < pow; i++ {
		f *= 1024
	}
	return int64(f + 0.5)
}
