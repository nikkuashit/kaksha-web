/**
 * MSW browser setup for browser-based development mocking (optional).
 * Can be used in development mode if backend is not available.
 */

import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";

export const worker = setupWorker(...handlers);
