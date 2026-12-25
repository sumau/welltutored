// Generates the React Query hooks in src/client/generated from the contract
// FastAPI writes, backend/openapi.json. How to change the API is in
// docs/api-contract.md.
import { defineConfig, type InputTransformerFn } from "orval";
import path from "node:path";

const contract = path.resolve(import.meta.dirname, "..", "backend", "openapi.json");
const apiClientReactSrc = path.resolve(import.meta.dirname, "src", "client");

// Our exports make assumptions about the title of the API being "Api" (i.e. generated output is `api.ts`).
const titleTransformer: InputTransformerFn = (config) => {
  config.info.title = "Api";

  return config;
};

export default defineConfig({
  "api-client-react": {
    input: {
      target: contract,
      override: {
        transformer: titleTransformer,
      },
    },
    output: {
      // Orval's word for the folder the output goes in, not the Workspace in
      // GLOSSARY.md. The output itself is `target` inside it.
      workspace: apiClientReactSrc,
      target: "generated",
      // Not this folder's tsconfig.json, which allows `.ts` in imports: Orval would
      // then write its imports that way and add exports to src/client/index.ts.
      tsconfig: { compilerOptions: { allowImportingTsExtensions: false } },
      client: "react-query",
      mode: "split",
      clean: true,
      override: {
        query: {
          version: 5,
        },
        fetch: {
          includeHttpResponseReturnType: false,
        },
        mutator: {
          path: path.resolve(apiClientReactSrc, "custom-fetch.ts"),
          name: "customFetch",
        },
      },
    },
  },
});
