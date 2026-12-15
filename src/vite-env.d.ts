/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USE_RIG?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
