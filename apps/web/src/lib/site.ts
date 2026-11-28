export const GITHUB_URL = "https://github.com/toovinod/jot";

const file = (path: string) => `${GITHUB_URL}/blob/main/${path}`;

export const docLinks = {
  license: file("LICENSE"),
  contributing: file("CONTRIBUTING.md"),
  security: file("SECURITY.md"),
};
