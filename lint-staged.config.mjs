const config = {
  "*.{ts,tsx,js,mjs}": ["eslint --max-warnings=0"],
  "*.{ts,tsx}": [() => "tsc --noEmit", () => "node --test"],
};

export default config;
