# Rules for working on this repository

- Edit `src/` only. `index.html` and `beta/index.html` are built: after every change run `python tools/build.py` and commit the result with the source.
- New features go into the beta: wrap them in `//@@beta` … `//@@end`. Removing markers (publishing to the live site) needs Yoav's OK.
- Never push straight to `main`. Push a branch, wait for `check-before-publish` to be green, then merge.
- Several chats work here: fetch `main` before starting and again before merging. If `src/` changed, rebuild; never resolve a conflict in `index.html` by hand.
- The repository is public: no personal emails, phones or secret keys.
