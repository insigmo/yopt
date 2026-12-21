package main

import (
	"strings"
	"unicode"
)

// fold maps Latin letters with diacritics to plain ones, so "Uzak Şehir"
// and "Uzak Sehir" are the same words. ё is folded to е for Russian.
var fold = func() map[rune]rune {
	groups := map[rune]string{
		'a': "àáâãäåāăą", 'c': "çćĉċč", 'd': "ďđ", 'e': "èéêëēĕėęě", 'g': "ĝğġģ", 'h': "ĥħ",
		'i': "ìíîïĩīĭįı", 'j': "ĵ", 'k': "ķ", 'l': "ĺļľŀł", 'n': "ñńņňŉ", 'o': "òóôõöøōŏő",
		'r': "ŕŗř", 's': "śŝşšș", 't': "ţťŧț", 'u': "ùúûüũūŭůűų", 'w': "ŵ", 'y': "ýÿŷ", 'z': "źżž",
	}
	m := map[rune]rune{}
	for base, chars := range groups {
		for _, c := range chars {
			m[c] = base
		}
	}
	m['ё'] = 'е'
	return m
}()

// normalize lower-cases s and folds diacritics.
func normalize(s string) string {
	var b strings.Builder
	b.Grow(len(s))
	for _, r := range strings.ToLower(s) {
		if f, ok := fold[r]; ok {
			r = f
		}
		b.WriteRune(r)
	}
	return b.String()
}

// tokens splits text into normalized words (letters and digits only),
// without duplicates, in order of first appearance.
func tokens(text string) []string {
	words := strings.FieldsFunc(normalize(text), func(r rune) bool {
		return !unicode.IsLetter(r) && !unicode.IsNumber(r)
	})
	seen := make(map[string]bool, len(words))
	out := words[:0]
	for _, w := range words {
		if seen[w] {
			continue
		}
		seen[w] = true
		out = append(out, w)
	}
	return out
}

// queryTokens are the words a search must match: single letters are dropped
// ("a", "и") because they match almost everything; single digits are kept.
func queryTokens(q string) []string {
	var out []string
	for _, t := range tokens(q) {
		if len([]rune(t)) == 1 && !unicode.IsDigit([]rune(t)[0]) {
			continue
		}
		out = append(out, t)
	}
	return out
}
