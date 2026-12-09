# KPI Management Frontend — Design System & UX Architecture

## 1. Design Direction
- **Visual Design System**: Apple Human Interface Guidelines (macOS 27 / iOS 27 — Liquid Glass, SF Pro / SF Mono typography, Apple Semantic System Colors, Light & Dark appearances, Segmented Controls, Gauges, Sheets, Inspector Panels, Split View).
- **Productivity Workflow Reference**: ClickUp Workspace Architecture (Product Spaces in left sidebar, Multi-View switching between Grouped List & Kanban Board, Status Pills, Inline Priority/Status updates, Slide-over Task Inspector Drawer, `⌘K` Command Palette).
- **UX & PM Skills Applied**: Built following `ux-design-from-scratch`, `ux-color`, `ux-typography`, `ux-layout-spacing-grids`, `ux-navigation`, `ux-dashboard`, `ux-tables`, `ux-empty-states`, `ux-login-signup`, `ux-information-architecture-audit`, and `ux-heuristics-audit`.

## 2. Foundations
| Foundation | Specification |
|---|---|
| **Typography** | `-apple-system, BlinkMacSystemFont, "SF Pro Display" / "SF Pro Text"` + `"SF Mono"` with `tabular-nums` for scores, points, and codes (`TASK-xxx`, `INC-xxx`, `TKT-xxx`). |
| **Color Hierarchy** | 60-30-10 neutral-dominant canvas (`#F5F5F7` light / `#0D0E10` Elevated Charcoal dark), layered bento surfaces (`#FFFFFF` / `#16171A` / `#212327`), Solar Amber (`#F5CE47`) primary CTA in dark mode + System Blue (`#007AFF` / `#2B83F6`), and semantic/identity colors (`#1BA958`, `#1C75E8`, `#EE8B2E`, `#DE429A`). |
| **Materials** | Liquid Glass translucent sidebar & sticky toolbars (`backdrop-filter: saturate(180%) blur(20px)`) with hairline separators (`1px solid var(--separator)`). |
| **Grid & Spacing** | Strict 4px/8px unit scale; macOS Split View (`248px` collapsible sidebar + fluid main canvas + `520px` right Inspector Panel). |
| **Accessibility** | WCAG 2.1 AA contrast across Light & Dark modes, keyboard shortcuts (`⌘K`, `Esc`), `prefers-reduced-motion` support, semantic `<table/th>` markup, never color-only status encoding. |

## 3. Backend Flow Fidelity (Zero Backend Modifications)
All API integrations strictly match `kpi-management-backend` (`/api/v1/*`) without altering any backend code or flow:
- Standard `{ meta, data }` envelope unwrapping, plus exact handling for backend exceptions:
  - `GET/POST/PUT /api/v1/calendar-events`: raw JSON (no `{ meta, data }` wrapper).
  - `GET /api/v1/monit/*` and `GET /api/v1/xendit/*`: raw upstream JSON.
  - `Deployment` endpoints: `snake_case` requests, `camelCase` responses (`productName`, `stagingDate`, `deploymentDate`, etc.).
  - `DailyLog`: negative IDs (`-subtask.ID`) represent subtasks inside `task_ids`.
  - Role-aware `GET /api/v1/kpi/dashboard` rendering Personal (Engineer/QA), PM (`pm_metrics`), and Lead/Admin views.
  - `TeamPerformance` quarter scoring: `ResultScore = (AverageSprintScore * 0.75) + (CapaianPointPct * 0.25)`.

## 4. Proposed UX Flow Improvements Requiring Backend Confirmation
*(Not implemented — documented for user approval before any backend changes)*:
1. **Daily Log Internal Tasks (`sprint_id: 0`)**: `GET /api/v1/daily-log/my-tasks` groups non-sprint internal tasks under `sprint_id: 0`, while `POST /api/v1/daily-log` validates `SprintID` with Gin `binding:"required"`, which rejects `0`. Confirm if backend validation should allow `0` (pointer `*int64`) so engineers can log non-sprint internal tasks directly.
2. **Ticket Convert-to-Task Assignment**: `POST /api/v1/tickets/:id/convert-to-task` accepts `sprint_id`, `assignee_id`, and `task_type` in the request body, but currently creates a backlog task without auto-assigning `assignee_id` or adding to `sprint_id`. Confirm if you want the backend flow updated to honor those fields.
3. **Roadmap Tags Inline Creation**: `POST /api/v1/prds/:id/tags` and `POST /api/v1/tasks/:id/tags` support creating a tag on the fly by `name`, whereas `POST /api/v1/roadmap-items/:id/tags` only accepts an existing `tag_id`. Confirm if you want inline tag creation unified across Roadmap too.
4. **Deployment JSON Casing Consistency**: Request DTOs use `snake_case` while response DTOs return `camelCase` mixed with `task_code` / `total_pages`. Currently handled transparently in the frontend adapter layer.


---

## 5. UI/UX & Bento Dark Mode Updates (2026-12-10)
- **Elevated Dark Mode & Bento Tokens**: Updated `.dark` surfaces (`#0D0E10` canvas, `#16171A` card, `#212327` elevated), Solar Amber (`#F5CE47`) primary CTAs, and solid identity avatar chips.
- **Adaptive Floating Sidebar & Header**: Floating `rounded-[20px]` sidebar adapting to Light & Dark modes, collapse toggle integrated beside the brand logo, and matching floating `rounded-[16px]` top toolbar.
- **Folder Card (`SectionCard variant="folder"`)**: Active Tasks card on Home uses a folder-tab silhouette with smooth curved step-down.
- **Sliding Tab Indicators**: Smooth spring/ease-out sliding active indicator across `SegmentedControl`, Calendar mobile switcher, and Chat category tabs.
- **Popover & Scroll Ergonomics**: Portal-anchored `DateRangePicker` and `SegmentedControl` overflow menus; dropdowns (`Select`, overflow menus, bulk popovers) auto-scroll when exceeding 5 items.
- **ClickUp-Style Floating Bulk Action Bar**: Selecting tasks on Home opens a bottom floating bar with Status, Assignees, Date, Product, and Delete actions.
- **Drag & Drop Physics**: Spring `layout="position"` reorder transitions on Home & Tasks, wobble animation on dragged Kanban cards, and center-outward water-ripple glow on the target status column upon drop.
