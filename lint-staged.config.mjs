// Run formatters only on files included in the commit.
export default {
  "*.{js,mjs,cjs,ts,tsx,json,css,md,yml,yaml}": "bun --bun prettier --write",
  "*.go": "gofmt -w",
};
