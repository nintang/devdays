# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Architecture

This is a Next.js application that provides an AI-powered copilot for exploring and analyzing emissions data from the Climate TRACE API.

- **Frontend**: The main application is a Next.js app. The entry point is `app/page.tsx`, and the main UI components are in the `components/` directory. The copilot interface is in `app/copilot/page.tsx`.
- **Backend**: API routes are in `app/api/`.
    - `app/api/copilot/route.ts`: The primary endpoint for the AI copilot, which uses the Vercel AI SDK and a set of tools to interact with the Climate TRACE API.
    - `app/api/langchain-copilot/route.ts`: An alternative implementation of the copilot using LangChain agents.
    - `app/api/facility-research/route.ts`: An endpoint for detailed research on specific facilities, using Tavily for web searches.
- **AI & LangChain**: The core of the AI functionality resides in the `lib/langchain/` directory.
    - `lib/langchain/tools/climate-trace.ts`: This file defines the `StructuredTool` classes that wrap the Climate TRACE API, enabling the AI to perform actions like searching for polluted places, getting emissions data, and comparing regions.
    - `lib/langchain/agents/climate-agent.ts`: This file creates and configures the LangChain agent that uses the tools to respond to user queries.
    - `docs/LANGCHAIN_TOOLS.md`: This file provides a detailed documentation of all the available LangChain tools, their parameters, and example usage.

## Common Commands

- **`npm run dev`**: Starts the development server with Turbopack.
- **`npm run build`**: Builds the application for production.
- **`npm run lint`**: Lints the codebase using ESLint.
- **`npm test`**: While there is no explicit `test` script in `package.json`, the project uses `vitest` for unit testing. To run the tests, you can use `npx vitest`.
- **`npx tsx scripts/test-langchain-tools.ts`**: Runs an interactive test suite for the LangChain Climate TRACE tools. This is useful for testing individual tools with custom parameters.
- **`npx tsx scripts/test-langchain-tools.ts --quick`**: Runs a quick, non-interactive test of the `SearchTopPollutedPlacesTool`.
