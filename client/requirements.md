## Packages
recharts | Beautiful data visualization for health metrics
date-fns | Human-readable date formatting for charts and chat
framer-motion | Smooth page transitions and micro-interactions
lucide-react | Essential icons for the UI

## Notes
- `client/replit_integrations/audio/` contains the audio streaming integration. It is imported relatively from `src/`.
- Auth relies on `/api/auth/me` to check session state.
- `valueJson` in metrics needs to be parsed based on `metricType`.
- Ensure SSE endpoints are queried with fetch rather than standard TanStack Query for streaming messages.
