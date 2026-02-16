import { env } from "#env";
import "#database";
import { bootstrap } from "@constatic/base";

await bootstrap({ meta: import.meta, env });