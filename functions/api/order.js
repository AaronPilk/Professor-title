// Cloudflare Pages Function for POST /api/order. Same handler the Worker uses,
// so the order form works whether the repo is deployed as Pages or as a Worker.
import { handleOrder } from "../../worker/order.js";

export const onRequest = ({ request, env }) => handleOrder(request, env);
