/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_STRATEGY?: "mock" | "http"
  readonly VITE_API_BASE_URL?: string
  readonly TANSTACK_ROUTER?: boolean
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
