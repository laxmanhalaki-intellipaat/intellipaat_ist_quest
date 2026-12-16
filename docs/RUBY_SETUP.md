# Ruby & CocoaPods Setup

The iOS build needs Ruby to run CocoaPods. This project pins its own Ruby version so it never depends on the Ruby that ships with macOS.

| What | Where | Value |
|---|---|---|
| Ruby version | `.ruby-version` | `3.3.12` |
| Bundler version | `Gemfile.lock` → `BUNDLED WITH` | `4.0.24` |
| Gem versions (CocoaPods etc.) | `Gemfile` / `Gemfile.lock` | CocoaPods `1.15.2` |
| Gem install location | `.bundle/config` → `BUNDLE_PATH` | `vendor/bundle` (git-ignored) |

`rbenv` reads `.ruby-version` and switches to Ruby 3.3.12 automatically whenever you are inside this folder.

---

## Why not the macOS Ruby?

macOS ships Ruby 2.6 at `/usr/bin/ruby`. It reached end of life in 2022, and recent Xcode SDKs no longer include the headers needed to compile native gems. Using it causes errors such as:

- `fatal error: 'ruby/config.h' file not found` / `An error occurred while installing json`
- `ffi requires ruby version >= 3.0 ... incompatible with ... ruby 2.6.10`
- `Ignoring ffi-1.16.3 because its extensions are not built`
- `undefined method 'untaint' for an instance of String` (old Bundler 1.17.2)

`npx react-native run-ios` / `yarn ios` runs `bundle install` before CocoaPods, so these errors appear there too, even if a manual `pod install` worked.

---

## First-time setup (new Mac or fresh clone)

### 1. Install rbenv and ruby-build

```sh
brew install rbenv ruby-build
# Already installed? Make sure ruby-build knows about 3.3.12:
brew upgrade ruby-build
```

### 2. Load rbenv in your shell

Add this **once** to the end of `~/.zshrc`:

```sh
eval "$(rbenv init - zsh)"
export LANG=en_US.UTF-8   # CocoaPods requires UTF-8
export LC_ALL=en_US.UTF-8
```

Open a new terminal afterwards. If `~/.zshrc` has an error on an earlier line (for example an unquoted path containing a space), zsh stops reading it and the rbenv line never runs. Fix any errors it prints when the terminal opens.

### 3. Install the pinned Ruby

```sh
cd /path/to/intellipaat_ist
rbenv install          # reads .ruby-version → installs 3.3.12
```

Verify from inside the project folder:

```sh
which ruby   # → /Users/<you>/.rbenv/shims/ruby
ruby -v      # → ruby 3.3.12
```

### 4. Install Bundler, gems and pods

```sh
gem install bundler    # once per Ruby version
bundle install         # installs CocoaPods etc. into vendor/bundle
yarn pods              # = cd ios && bundle exec pod install
```

Always use `bundle exec pod …` (or `yarn pods`), never a global `pod`, so everyone uses the CocoaPods version locked in `Gemfile.lock`.

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `ruby -v` prints `2.6.10` | rbenv isn't loaded; `/usr/bin/ruby` is used | Do step 2 and open a new terminal |
| `rbenv: version '3.3.12' is not installed` | Pinned Ruby is missing | `brew upgrade ruby-build && rbenv install` |
| `ruby-build: definition not found: 3.3.12` | ruby-build is out of date | `brew upgrade ruby-build` |
| `Could not find 'bundler' (4.0.24)` | Bundler not installed for this Ruby | `gem install bundler` |
| `linked to incompatible .../libruby...dylib` | Gems in `vendor/bundle` were built by a different Ruby install (e.g. Homebrew Ruby vs rbenv Ruby) | `rm -rf vendor/bundle && bundle install` |
| `undefined method 'untaint'` | Very old Bundler is being used | Check `ruby -v` is 3.3.12, then `gem install bundler` |
| `CocoaPods requires your terminal to be using UTF-8` | Locale not set | Add the `LANG`/`LC_ALL` lines from step 2 |
| `/opt/homebrew is not writable` | Homebrew folder owned by another user (e.g. after migration) | `sudo chown -R $(whoami) /opt/homebrew` |

## Upgrading Ruby later

1. `rbenv install <new-version>`
2. Update `.ruby-version`
3. `rm -rf vendor/bundle && gem install bundler && bundle install`
4. `yarn pods`
5. Commit `.ruby-version`, `Gemfile.lock` and `ios/Podfile.lock` together.
