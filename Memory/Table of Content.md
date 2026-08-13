### Module 1 — Python You Actually Need

- Variables, data types, and type conversion
- Conditionals and loops (and when to avoid them)
- Functions — parameters, return values, default args
- List comprehensions — the one "fancy" syntax worth learning early
- Error handling — try/except/finally, raising custom errors
- Working with JSON — parsing, reading, writing
- Environment variables — python-dotenv, keeping secrets out of code
- f-strings and string formatting properly

---

### Module 2 — Data Structures That Matter

- Lists, tuples, dictionaries, sets — and when to use each
- Nested dictionaries and lists (this is 80% of real API data)
- Looping through complex data structures
- Sorting, filtering, and transforming data
- Working with dates and times (datetime module)

---

### Module 3 — Files, Folders & Automation

- Reading and writing text files and CSVs
- os and pathlib — navigating file systems in code
- Automating repetitive file tasks (rename, move, organize)
- Running scheduled scripts (cron basics / schedule library)
- Sending emails programmatically (smtplib / SendGrid)
- Web scraping basics — requests + BeautifulSoup

---

### Module 4 — Functions & Code Structure (Going Deeper)

- *args and **kwargs
- Lambda functions
- Decorators — what they are and why FastAPI uses them everywhere
- Scope — local vs global vs closure
- Writing clean, reusable code — DRY principle in practice
- Modules and packages — structuring your own code properly

---

### Module 5 — Object-Oriented Python

- Classes and objects
- __init__, instance vs class variables
- Methods, properties
- Inheritance basics
- When to use classes vs just functions (important — most tutorials overuse OOP)
- Dataclasses — the modern, cleaner way to structure data

---

### Module 6 — Working with APIs (Client Side)

- How APIs work — REST, HTTP methods, status codes
- The requests library — GET, POST, headers, authentication
- Handling API responses — parsing JSON, error codes
- API keys and auth patterns — Bearer tokens, Basic auth
- Rate limiting and retries
- Calling OpenAI, Anthropic, and Groq APIs directly (raw, no frameworks)
- Building a small API client class from scratch

---

### Module 7 — FastAPI (Complete)

- Project structure and setup
- Path parameters and query parameters
- Request body with Pydantic models
- Response models and status codes
- Dependency injection — the core FastAPI concept
- Middleware — logging, CORS, auth
- Background tasks
- Error handling and custom exceptions
- Routers — splitting a big API into clean modules
- Authentication — API keys and JWT basics
- Async/await — why FastAPI uses it and how to think about it
- Testing your API with pytest and httpx
- Deploying FastAPI (Railway, Render, or a VPS)

---

### Module 8 — Data with Pandas & NumPy

- NumPy arrays — why they're faster than lists
- Pandas DataFrames — loading, inspecting, cleaning data
- Filtering, sorting, grouping data
- Merging and joining datasets
- Handling missing data
- Reading/writing CSV, Excel, JSON with Pandas
- Basic data analysis on a real dataset

---

### Module 9 — SQL & Databases

- SQL fundamentals — SELECT, WHERE, JOIN, GROUP BY, ORDER BY
- Connecting Python to a database (psycopg2 / SQLAlchemy basics)
- Using Supabase with Python properly
- CRUD operations from code
- When to use SQL vs just Pandas

---

### Module 10 — Automation & Real-World Scripts

- Automating browser tasks — Playwright or Selenium
- Working with spreadsheets in Python (openpyxl)
- Building a CLI tool (argparse / Typer)
- Webhook receivers in FastAPI
- Scheduling and running background jobs
- Putting it all together — multi-step automation pipeline