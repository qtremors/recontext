# {{PROJECT_NAME}} - Developer Documentation

> Comprehensive documentation for developers working on {{PROJECT_NAME}}.

**Version:** {{PROJECT_VERSION}} | **Last Updated:** {{CURRENT_DATE}}

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [API Routes](#api-routes)
- [Environment Variables](#environment-variables)
- [Configuration](#configuration)
- [Testing](#testing)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)

<!-- Customize TOC based on which sections you include -->

---

## Architecture Overview

<!-- Describe your project's architecture -->

{{PROJECT_NAME}} follows a **{{ARCHITECTURE_PATTERN}}** architecture:

<!-- Option 1: ASCII diagram -->
```
┌──────────────────────────────────────────────────────────────┐
│                         {{LAYER_1}}                           │
│              {{LAYER_1_DESCRIPTION}}                          │
└──────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│                         {{LAYER_2}}                           │
│              {{LAYER_2_DESCRIPTION}}                          │
└──────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│                         {{LAYER_3}}                           │
│              {{LAYER_3_DESCRIPTION}}                          │
└──────────────────────────────────────────────────────────────┘
```

<!-- Option 2: Simple description
The project is organized with:
- **{{LAYER_1}}**: {{DESCRIPTION}}
- **{{LAYER_2}}**: {{DESCRIPTION}}
-->

### Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| {{DECISION}} | {{RATIONALE}} |
| {{DECISION}} | {{RATIONALE}} |

---

## Project Structure

```
{{PROJECT_NAME}}/
├── {{FOLDER}}/               # {{DESCRIPTION}}
│   ├── {{SUBFOLDER}}/        # {{DESCRIPTION}}
│   │   ├── {{FILE}}          # {{DESCRIPTION}}
│   │   └── {{FILE}}          # {{DESCRIPTION}}
│   └── {{FILE}}              # {{DESCRIPTION}}
├── {{FOLDER}}/               # {{DESCRIPTION}}
├── README.md                 # User-facing documentation
├── DEVELOPMENT.md            # This file
├── CHANGELOG.md              # Version history
├── LICENSE.md                # License terms
└── {{CONFIG_FILES}}          # {{DESCRIPTION}}
```

---

<!-- OPTIONAL: Database section - for projects with databases -->
## Database Schema

### Models Overview ({{MODEL_COUNT}} total)

| Model | Purpose | Key Fields |
|-------|---------|------------|
| **{{MODEL_NAME}}** | {{PURPOSE}} | `{{FIELD}}`, `{{FIELD}}` |
| **{{MODEL_NAME}}** | {{PURPOSE}} | `{{FIELD}}`, `{{FIELD}}` |

### Relationships Diagram

```
{{MODEL_1}} ──── 1:N ──── {{MODEL_2}} ──── N:1 ──── {{MODEL_3}}
     │
     └──── 1:1 ──── {{MODEL_4}}
```

<!-- Or describe relationships in prose -->

---
<!-- END OPTIONAL -->

<!-- OPTIONAL: API section - for projects with API endpoints -->
## API Routes

### {{ROUTE_CATEGORY}}

| Method | Path | Handler | Description |
|--------|------|---------|-------------|
| GET | `/{{path}}/` | `{{handler}}` | {{DESCRIPTION}} |
| POST | `/{{path}}/` | `{{handler}}` | {{DESCRIPTION}} |
| PUT | `/{{path}}/:id/` | `{{handler}}` | {{DESCRIPTION}} |
| DELETE | `/{{path}}/:id/` | `{{handler}}` | {{DESCRIPTION}} |

### {{ROUTE_CATEGORY}}

| Method | Path | Handler | Description |
|--------|------|---------|-------------|
| GET | `/{{path}}/` | `{{handler}}` | {{DESCRIPTION}} |

---
<!-- END OPTIONAL -->

## Environment Variables

### Required

| Variable | Description | Example |
|----------|-------------|---------|
| `{{VAR_NAME}}` | {{DESCRIPTION}} | `{{EXAMPLE}}` |
| `{{VAR_NAME}}` | {{DESCRIPTION}} | `{{EXAMPLE}}` |

### Optional

| Variable | Description | Default |
|----------|-------------|---------|
| `{{VAR_NAME}}` | {{DESCRIPTION}} | `{{DEFAULT}}` |

---

## Configuration

### {{CONFIG_CATEGORY}}

| Setting | Default | Description |
|---------|---------|-------------|
| `{{SETTING}}` | {{DEFAULT}} | {{DESCRIPTION}} |
| `{{SETTING}}` | {{DEFAULT}} | {{DESCRIPTION}} |

---

<!-- OPTIONAL: Key Components section -->
## Key Components

### {{COMPONENT_NAME}}

{{COMPONENT_DESCRIPTION}}

| Method/Function | Description |
|-----------------|-------------|
| `{{NAME}}()` | {{DESCRIPTION}} |
| `{{NAME}}()` | {{DESCRIPTION}} |

---
<!-- END OPTIONAL -->

## Testing

### Running Tests

```bash
# All tests
{{TEST_COMMAND}}

# Specific test file/module
{{TEST_SPECIFIC_COMMAND}}

# With verbosity/coverage
{{TEST_VERBOSE_COMMAND}}
```

### Test Coverage

| Test File/Category | Coverage |
|--------------------|----------|
| `{{TEST_FILE}}` | {{COVERAGE_DESCRIPTION}} |
| `{{TEST_FILE}}` | {{COVERAGE_DESCRIPTION}} |

---

## Deployment

### {{PLATFORM_NAME}} Deployment

1. {{STEP_1}}
2. {{STEP_2}}
3. {{STEP_3}}

<!-- Or with code blocks -->
```bash
# Build command
{{BUILD_COMMAND}}

# Start command
{{START_COMMAND}}
```

### Production Checklist

- [ ] {{CHECKLIST_ITEM}}
- [ ] {{CHECKLIST_ITEM}}
- [ ] {{CHECKLIST_ITEM}}

---

<!-- OPTIONAL: CLI Commands section -->
## Commands

### `{{COMMAND_NAME}}`

{{COMMAND_DESCRIPTION}}

```bash
{{COMMAND_USAGE}}
```

---
<!-- END OPTIONAL -->

## Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| **{{ISSUE}}** | {{SOLUTION}} |
| **{{ISSUE}}** | {{SOLUTION}} |

### Debug Mode

{{DEBUG_INSTRUCTIONS}}

```bash
{{DEBUG_COMMAND}}
```

---

## Contributing

### Code Style

- {{STYLE_GUIDELINE}}
- {{STYLE_GUIDELINE}}
- {{STYLE_GUIDELINE}}

### Pull Request Process

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/{{feature-name}}`)
3. Make your changes
4. Run tests (`{{TEST_COMMAND}}`)
5. Commit with clear messages
6. Push and create a Pull Request

### Project Standards

- {{STANDARD}}
- {{STANDARD}}

---

<p align="center">
  <a href="README.md">← Back to README</a>
</p>
