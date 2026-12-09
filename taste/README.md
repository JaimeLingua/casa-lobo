# Your taste for "What to watch"

`build_taste.py` turns an IMDb export into `casa-lobo/assets/taste.js`: genre, language and decade weights from your ratings, the titles you have seen (hidden from every row), and your watchlist with the US streaming services each title is on.

1. Write `taste/imdb-ratings.txt` as `tt0111161:9 tt0068646:8 ...` (IMDb id and your rating, separated by spaces).
2. Write `taste/imdb-watchlist.txt` as `tt0133093 tt1375666 ...`.
3. Put your TMDB key in `secrets/config.json` and run `python3 taste/build_taste.py`.

The repo ships an empty `taste.js`, so the rows work without it; they just are not personal.
