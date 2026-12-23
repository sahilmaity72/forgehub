# ForgeHub Architecture

## System Context

```mermaid
flowchart TB
  Visitor["Public Visitor"] --> Web["React 19 SPA (client/)"]
  Member["Authenticated Developer"] --> Web
  Admin["Admin Moderator"] --> Web
  Web -->|REST JSON /api/*| Server["Express 5 API (server/app.js)"]
  Web <-->|WebSocket| Socket["Socket.IO (server/sockets/)"]
  Server --> Mongo[("MongoDB")]
  Socket --> Mongo
  Server --> Cloud["Cloudinary (images)"]
  Server --> GitHub["GitHub REST API (read-only)"]
```

## Request Lifecycle (Layers)

```mermaid
flowchart LR
  Req["HTTP Request"] --> Helmet["Helmet + CORS + JSON 100kb"]
  Helmet --> Health{"Health probe?"}
  Health -->|Yes| Resp["200 / 503"]
  Health -->|No| Log["requestLogger (X-Request-Id)"]
  Log --> RL["Rate Limiter"]
  RL --> Auth["protect / optionalAuth / requireAdmin"]
  Auth --> Ctrl["Controller (validate allow-list)"]
  Ctrl --> Svc["Service (atomic rules)"]
  Svc --> Map["Mapper / JSON Response"]
  Map --> Err["notFound / errorHandler"]
```

## Socket.IO Flow

```mermaid
sequenceDiagram
  participant C as Client
  participant S as Socket.IO Server
  participant DB as MongoDB
  C->>S: Connect with auth.token
  S->>DB: Verify JWT + load User (reject suspended)
  S-->>C: Join user:<id> room
  C->>S: room:join { projectId }
  S->>DB: Verify owner or member
  S-->>C: Ack { ok: true, online } + presence:update
  C->>S: message:send { projectId, text, clientId }
  S->>DB: Save (unique clientId prevents duplicates)
  S-->>C: Broadcast message:new + ack { ok: true }
```

## Collections ER Diagram

```mermaid
erDiagram
  USER ||--o{ PROJECT : owns
  USER ||--o{ COLLABORATION_REQUEST : submits
  USER ||--o{ TASK : assigned
  USER ||--o{ MESSAGE : sends
  USER ||--o{ NOTIFICATION : receives
  USER ||--o{ LIKE : gives
  USER ||--o{ BOOKMARK : saves
  USER ||--o{ REPORT : files
  USER ||--o{ AUDIT_LOG : performs
  PROJECT ||--o{ COLLABORATION_REQUEST : has
  PROJECT ||--o{ TASK : tracks
  PROJECT ||--o{ MESSAGE : contains
  PROJECT ||--o| SHOWCASE : publishes
  SHOWCASE ||--o{ LIKE : receives
  SHOWCASE ||--o{ BOOKMARK : receives
```

## Pure vs Side-Effect Separation
- **Pure modules** (`utils/*`, `config/envSchema.js`, `services/matchingService.js`) never import Mongoose, Express, sockets, or network libraries.
- **Services** own invariants (e.g. `services/teamService.js` is the only code that edits `members` and `memberRoles`; `services/projectCascade.js` is shared by owner and admin project deletion).
