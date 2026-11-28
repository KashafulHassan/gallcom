import { createApp } from "./index.js";
import { env } from "./config/env.js";

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`gallcom API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});