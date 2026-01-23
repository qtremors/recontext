---
title: "FastAPI"
date: "2024-03-20"
tags: ["fastapi", "python", "api", "async", "rest", "web"]
excerpt: "Modern, fast web framework for building APIs with Python type hints"
---

# Getting Started

Installation and basic setup

## Installation & Setup

Install FastAPI and create your first app

<CodeTabs labels={["Quick Reference", "Detailed Example"]}>

```bash
# Install FastAPI with all dependencies
pip install "fastapi[all]"

# Or minimal install
pip install fastapi
pip install uvicorn[standard]
```

```bash
# Detailed installation with specific versions
pip install fastapi==0.110.0
pip install uvicorn[standard]==0.27.1
```

</CodeTabs>

<Callout type="tip" title="FastAPI Features">
- **Fast**: Very high performance, on par with NodeJS and Go.
- **Fast to code**: Increase the speed to develop features by about 200% to 300%.
- **Fewer bugs**: Reduce about 40% of human (developer) induced errors.
- **Intuitive**: Great editor support. Completion everywhere. Less time debugging.
</Callout>

<div className="flex gap-2 mt-4">
    <Badge variant="secondary">installation</Badge>
    <Badge variant="secondary">setup</Badge>
</div>

---

# Basic Application

Create your first FastAPI application

## Creating the App

<CodeTabs labels={["Quick Reference", "Detailed Example"]}>

```python
from fastapi import FastAPI

app = FastAPI()

@app.get("/")
async def root():
    return {"message": "Hello World"}

# Run with: uvicorn main:app --reload
```

```python
from fastapi import FastAPI
from enum import Enum

class ModelName(str, Enum):
    alexnet = "alexnet"
    resnet = "resnet"
    lenet = "lenet"

app = FastAPI()

@app.get("/models/{model_name}")
async def get_model(model_name: ModelName):
    if model_name is ModelName.alexnet:
        return {"model_name": model_name, "message": "Deep Learning FTW!"}

    if model_name.value == "lenet":
        return {"model_name": model_name, "message": "LeCNN all the images"}

    return {"model_name": model_name, "message": "Have some residuals"}
```

</CodeTabs>

<Callout type="note" title="Automatic Docs">
- **Interactive API docs**: Automatic interactive API documentation (provided by Swagger UI).
- **Alternative API docs**: Alternative automatic documentation (provided by ReDoc).
</Callout>
