# Concurrency in Go

Single-page interactive talk slides for a 5–7 minute Programming Paradigms presentation
(Caucasus University). Offline-friendly static HTML/CSS/JS — no build step, no CDN.

## Run

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

Then visit `http://127.0.0.1:8080`.

## Controls

- ← / → / Space — previous / next slide
- On-screen arrows — same
- F — fullscreen
- Demo buttons reset cleanly for live reruns

## Slides

1. Title  
2. Concurrency vs parallelism  
3. Goroutines & M:N scheduler  
4. Channels (interactive)  
5. `select` + timeout  
6. `WaitGroup` & `Mutex`  
7. Race condition + `go run -race`  
8. Deadlock  
9. Worker pool (interactive)  
10. Closing quote & questions  
