package main

import (
	"embed"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"
	"sync"
	"time"
)

//go:embed index.html data.json styles.css app.js
var assets embed.FS

type Entry struct {
	Done    bool   `json:"done"`
	Revised bool   `json:"revised"`
	Date    string `json:"date"`
	Note    string `json:"note"`
}

var state = map[string]Entry{}
var mu sync.Mutex

func main() {
	if b, e := os.ReadFile("progress.json"); e == nil {
		if json.Unmarshal(b, &state) != nil {
			log.Fatal("Invalid progress.json")
		}
	} else if !os.IsNotExist(e) {
		log.Fatal(e)
	}
	if state == nil {
		state = map[string]Entry{}
	}
	http.HandleFunc("/api/progress", func(w http.ResponseWriter, r *http.Request) {
		mu.Lock()
		defer mu.Unlock()
		w.Header().Set("Content-Type", "application/json")
		if r.Method == "GET" {
			json.NewEncoder(w).Encode(state)
			return
		}
		if r.Method != "PUT" {
			http.Error(w, "Method not allowed", 405)
			return
		}
		var v struct {
			ID    int   `json:"id"`
			Entry Entry `json:"entry"`
		}
		if json.NewDecoder(http.MaxBytesReader(w, r.Body, 65536)).Decode(&v) != nil || v.ID < 1 || v.ID > 191 || len(v.Entry.Note) > 10000 {
			http.Error(w, "Invalid entry", 400)
			return
		}
		k := strconv.Itoa(v.ID)
		old := state[k]
		if v.Entry.Done {
			if old.Done {
				v.Entry.Date = old.Date
			} else {
				v.Entry.Date = time.Now().UTC().Format(time.RFC3339)
			}
		} else {
			v.Entry.Date = ""
			v.Entry.Revised = false
		}
		next := map[string]Entry{}
		for k, e := range state {
			next[k] = e
		}
		next[k] = v.Entry
		b, _ := json.MarshalIndent(next, "", "  ")
		if e := os.WriteFile("progress.tmp", b, 0600); e != nil {
			http.Error(w, "Save failed", 500)
			return
		}
		if e := os.Rename("progress.tmp", "progress.json"); e != nil {
			http.Error(w, "Save failed", 500)
			return
		}
		state = next
		json.NewEncoder(w).Encode(state[k])
	})
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		p := strings.TrimPrefix(r.URL.Path, "/")
		if p == "" {
			p = "index.html"
		}
		if p != "index.html" && p != "data.json" && p != "styles.css" && p != "app.js" {
			http.NotFound(w, r)
			return
		}
		b, _ := assets.ReadFile(p)
		if p == "data.json" {
			w.Header().Set("Content-Type", "application/json")
		} else if p == "styles.css" {
			w.Header().Set("Content-Type", "text/css; charset=utf-8")
		} else if p == "app.js" {
			w.Header().Set("Content-Type", "text/javascript; charset=utf-8")
		} else {
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
		}
		w.Write(b)
	})
	log.Println("DSA Tracker: http://localhost:8080")
	log.Fatal(http.ListenAndServe("127.0.0.1:8080", nil))
}
