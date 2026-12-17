# Study Tracker

Manage courses and track assignments from **To Do** through **Doing** to **Done**. Filter tasks by course and status, change progress, or open a course to edit its details and see its tasks. A course with tasks cannot be deleted.

## Run from a clean clone

Install Git and Docker with Compose. Start Docker, then run these commands.

```sh
git clone https://github.com/azraucun/study-tracker.git
cd study-tracker
cp .env.example .env
```

Edit the root `.env` before the first start. Set `WEB_PORT=8080`, `MONGO_DATABASE=study_tracker`, a new `MONGO_USER` and a strong random `MONGO_PASSWORD`. Use letters and digits for credentials because Compose inserts them directly into the MongoDB URI. Mongo initializes credentials on an empty volume. Keep real environment files out of Git.

```sh
docker compose up -d --build
docker compose ps
docker compose exec api node seed.js
```

Open [Study Tracker](http://localhost:8080). If the API is still connecting, wait for its startup message before seeding. The seed script matches courses by code and tasks by course and title, so running it again with unchanged sample data avoids duplicates.

## Development without Docker

Use Node.js 26 LTS, npm and a running local MongoDB on 127.0.0.1:27017. From the repository root in terminal one, run

```sh
cd server
npm ci
cp .env.example .env
node --env-file=.env seed.js
npm run dev
```

Adjust `MONGODB_URI` in server/.env before seeding if needed. The API uses port 3000 and development mode by default. I chose Node's built-in `--env-file` so development needs no extra package. Compose injects variables directly and the image starts with `node server.js`.

In a second terminal at the repository root, run

```sh
cd client
npm ci
npm run dev
```

Open [Vite](http://localhost:5173). Vite forwards relative /api requests to localhost:3000. In Compose, nginx serves the build and forwards the same paths to api:3000.

## File guide

| Path | Responsibility |
| --- | --- |
| server/config.js | Reads the environment once, validates the URI and port and freezes settings. |
| server/app.js | Registers JSON parsing, both routers, the fallback and the final error handler in order. |
| server/server.js | Connects to MongoDB before listening on 0.0.0.0. |
| server/models/ | Course.js and Task.js define the rules. transform.js exposes id and removes _id and __v. |
| server/routes/courses.js | Course CRUD under /api/courses and the task check before deletion. |
| server/routes/tasks.js | Task CRUD under /api/tasks, course lookup, filters and pagination. |
| server/middleware/HttpError.js | Carries a status, a message and details. |
| server/middleware/notFound.js | Turns unmatched requests into 404 errors. |
| server/middleware/errorHandler.js | Maps failures to JSON and logs unexpected errors while hiding their internals. |
| client/src/ | App.jsx defines routes, pages load data, components render forms and lists, and api wraps fetch. |
| client/nginx.conf | Preserves /api paths and serves the React entry point for client routes. |
| compose.yaml | Connects the two Dockerfile builds and MongoDB with a named volume. |

## Design questions

### 1. Why separate app.js and server.js?

I can import app.js to inspect routes without starting a listener. Keeping startup in server.js also makes the order clear. The database must connect before the server accepts requests.

### 2. Why register the error handler last?

Express moves forward through the middleware stack when a route throws or an async handler rejects. A handler above the routers would miss those errors, so the response could lose the common JSON format.

### 3. Why does refreshing a course need try_files?

A refresh asks nginx for the full course URL. There is no file named after the course ID in the build. After checking for a file or directory, nginx sends index.html so React Router can read the address and render the course.

### 4. Why mongo:27017?

Compose provides DNS for service names on the shared network. Inside the API container, localhost points back to the API container itself. The database runs in the separate mongo service.

### 5. Why keep MongoDB private?

Only the API needs database access, so publishing a host port would expose an unnecessary entry point. Docker can route published traffic through forwarding rules before host firewall tools such as UFW apply their normal input rules. I publish only nginx. See [Docker and firewalls](https://docs.docker.com/engine/network/packet-filtering-firewalls/).

### 6. Express or nginx for React?

For a small demo I would use Express static middleware to keep deployment simple. For this project I prefer nginx because it can serve assets and handle refreshes while Express focuses on JSON requests. Each image can also be rebuilt separately.

### 7. What does down -v change?

A normal down removes the containers and Compose network while keeping the named volume. Adding -v also removes this project's named MongoDB volume, so the next startup would initialize an empty database.

## Self-study

### [Waiting for MongoDB](https://docs.docker.com/compose/how-tos/startup-order/)

A running container may still be initializing MongoDB.  
The healthcheck uses mongosh to ping the database through its service name.  
The API waits for service_healthy before starting and connects before listening.  
The restart policy provides another attempt if startup fails.

### [Mongoose pagination](https://mongoosejs.com/docs/api/query.html)

I sort by createdAt descending and use _id to break ties.  
skip moves past (page − 1) × limit results and limit selects one page.  
countDocuments uses the same filters to count all matches before pagination.  
The default is 10 and the maximum of 50 bounds the response size.

### [Compose variables](https://docs.docker.com/compose/how-tos/environment-variables/set-environment-variables/)

Compose substitutes `${VARIABLE}` in YAML using values from the shell or root .env.  
The environment section explicitly passes selected values into a service.  
An env_file can supply a list of container variables from a file.  
Here I use interpolation and environment to give the API its URI and MongoDB its initialization settings.

## Challenges

The first API startup failed with ECONNREFUSED because MongoDB was not listening on port 27017. Starting the development database resolved the connection error. Later, a filtered request still returned page one because only the import had been saved. Checking the actual JSON after saving the route helped me catch that.

## Terminal evidence

These excerpts keep the status lines and JSON bodies and omit routine HTTP headers. IDs are from this run. Use the IDs returned by your own database when repeating the tests.

### Published ports

```text
docker compose ps
NAME                    IMAGE                 COMMAND                  SERVICE   CREATED         STATUS                   PORTS
study-tracker-api-1     study-tracker-api     "docker-entrypoint.s…"   api       8 minutes ago   Up 8 minutes             3000/tcp
study-tracker-mongo-1   mongo:8               "docker-entrypoint.s…"   mongo     8 minutes ago   Up 8 minutes (healthy)   27017/tcp
study-tracker-nginx-1   study-tracker-nginx   "/docker-entrypoint.…"   nginx     8 minutes ago   Up 8 minutes             0.0.0.0:8080->80/tcp, [::]:8080->80/tcp
```

Only nginx has host mappings. The internal TCP ports have no host mapping.

### API errors

```text
curl -i -X POST http://localhost:8080/api/courses -H "Content-Type: application/json" -d '{"name":'
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid JSON","details":[]}}
```

```text
curl -i http://localhost:8080/api/courses/abc
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid id","details":[]}}
```

```text
curl -i http://localhost:8080/api/courses/000000000000000000000000
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Course not found","details":[]}}
```

```text
curl -i -X POST http://localhost:8080/api/courses -H "Content-Type: application/json" -d '{"name":"A","code":"TEST101"}'
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Validation failed","details":[{"field":"name","message":"Path `name` (`A`, length 1) is shorter than the minimum allowed length (2)."}]}}
```

```text
curl -i -X POST http://localhost:8080/api/courses -H "Content-Type: application/json" -d '{"name":"Web Programming","code":"WEB101"}'
HTTP/1.1 409 Conflict
{"error":{"status":409,"message":"Duplicate value","details":[]}}
```

```text
curl -i -X DELETE http://localhost:8080/api/courses/6b244a102854a81a6ad096ee
HTTP/1.1 409 Conflict
{"error":{"status":409,"message":"Cannot delete a course with tasks","details":[]}}
```

```text
curl -i http://localhost:8080/api/unknown
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Cannot GET /api/unknown","details":[]}}
```

### Task listing before the persistence test

```text
curl -i "http://localhost:8080/api/tasks?status=done"
HTTP/1.1 200 OK
{
  "items": [
    {
      "title": "Prepare project documentation",
      "course": {
        "code": "SE101",
        "name": "Software Engineering",
        "id": "6b244a102854a81a6ad096ee"
      },
      "createdAt": "2026-12-17T20:46:08.546Z",
      "status": "done",
      "updatedAt": "2026-12-17T20:46:08.546Z",
      "id": "6b244a102854a81a6ad096f7"
    },
    {
      "title": "Practice MongoDB",
      "course": {
        "code": "DB101",
        "name": "Database Systems",
        "id": "6b244a102854a81a6ad096ed"
      },
      "createdAt": "2026-12-17T20:46:08.544Z",
      "status": "done",
      "updatedAt": "2026-12-17T20:46:08.544Z",
      "id": "6b244a102854a81a6ad096f4"
    },
    {
      "title": "Learn Docker Compose",
      "course": {
        "code": "WEB101",
        "name": "Web Programming",
        "id": "6b244a102854a81a6ad096ec"
      },
      "createdAt": "2026-12-17T20:46:08.541Z",
      "status": "done",
      "updatedAt": "2026-12-17T20:46:08.541Z",
      "id": "6b244a102854a81a6ad096f1"
    }
  ],
  "page": 1,
  "limit": 10,
  "total": 3
}
```

```text
curl -i "http://localhost:8080/api/tasks?course=6b244a102854a81a6ad096ee"
HTTP/1.1 200 OK
{
  "items": [
    {
      "title": "Prepare project documentation",
      "course": {
        "code": "SE101",
        "name": "Software Engineering",
        "id": "6b244a102854a81a6ad096ee"
      },
      "createdAt": "2026-12-17T20:46:08.546Z",
      "status": "done",
      "updatedAt": "2026-12-17T20:46:08.546Z",
      "id": "6b244a102854a81a6ad096f7"
    },
    {
      "title": "Review software requirements",
      "course": {
        "code": "SE101",
        "name": "Software Engineering",
        "id": "6b244a102854a81a6ad096ee"
      },
      "createdAt": "2026-12-17T20:46:08.546Z",
      "status": "doing",
      "updatedAt": "2026-12-17T20:46:08.546Z",
      "id": "6b244a102854a81a6ad096f6"
    },
    {
      "title": "Create UML diagrams",
      "course": {
        "code": "SE101",
        "name": "Software Engineering",
        "id": "6b244a102854a81a6ad096ee"
      },
      "createdAt": "2026-12-17T20:46:08.545Z",
      "status": "todo",
      "updatedAt": "2026-12-17T20:46:08.545Z",
      "id": "6b244a102854a81a6ad096f5"
    }
  ],
  "page": 1,
  "limit": 10,
  "total": 3
}
```

```text
curl -i "http://localhost:8080/api/tasks?page=2&limit=2"
HTTP/1.1 200 OK
{
  "items": [
    {
      "title": "Create UML diagrams",
      "course": {
        "code": "SE101",
        "name": "Software Engineering",
        "id": "6b244a102854a81a6ad096ee"
      },
      "createdAt": "2026-12-17T20:46:08.545Z",
      "status": "todo",
      "updatedAt": "2026-12-17T20:46:08.545Z",
      "id": "6b244a102854a81a6ad096f5"
    },
    {
      "title": "Practice MongoDB",
      "course": {
        "code": "DB101",
        "name": "Database Systems",
        "id": "6b244a102854a81a6ad096ed"
      },
      "createdAt": "2026-12-17T20:46:08.544Z",
      "status": "done",
      "updatedAt": "2026-12-17T20:46:08.544Z",
      "id": "6b244a102854a81a6ad096f4"
    }
  ],
  "page": 2,
  "limit": 2,
  "total": 9
}
```

### MongoDB authentication

```text
docker compose exec mongo mongosh --quiet --eval "db.adminCommand({listDatabases:1})"
MongoServerError: Command listDatabases requires authentication
```

```text
docker compose exec mongo sh -c 'mongosh --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --eval "db.adminCommand({listDatabases:1})"'
{
  databases: [
    { name: 'admin', sizeOnDisk: Long('102400'), empty: false },
    { name: 'config', sizeOnDisk: Long('61440'), empty: false },
    { name: 'local', sizeOnDisk: Long('73728'), empty: false },
    { name: 'study_tracker', sizeOnDisk: Long('151552'), empty: false }
  ],
  totalSize: Long('389120'),
  totalSizeMb: Long('0'),
  ok: 1
}
```

### Persistence before restart

```text
curl -i -X POST http://localhost:8080/api/tasks -H "Content-Type: application/json" -d '{"title":"Persistence Test","course":"6b244a102854a81a6ad096ee"}'
HTTP/1.1 201 Created
{"title":"Persistence Test","course":{"code":"SE101","name":"Software Engineering","id":"6b244a102854a81a6ad096ee"},"status":"todo","createdAt":"2026-12-17T20:54:56.287Z","updatedAt":"2026-12-17T20:54:56.287Z","id":"6b244c20eb73d9f7f8008f4b"}
```

### Persistence after restart

```text
docker compose down
docker compose up -d
curl -i http://localhost:8080/api/tasks/6b244c20eb73d9f7f8008f4b
HTTP/1.1 200 OK
Server: nginx/1.31.8
Date: Thu, 17 Dec 2026 20:58:54 GMT
Content-Type: application/json; charset=utf-8
Content-Length: 242
Connection: keep-alive
X-Powered-By: Express
ETag: W/"f2-HQVdP6WJYVbeLUMUkXz75aBOFCY"

{"title":"Persistence Test","course":{"code":"SE101","name":"Software Engineering","id":"6b244a102854a81a6ad096ee"},"status":"todo","createdAt":"2026-12-17T20:54:56.287Z","updatedAt":"2026-12-17T20:54:56.287Z","id":"6b244c20eb73d9f7f8008f4b"}
```

The same task ID survived because Compose reused the named volume. Running docker compose down -v would have removed that volume and its data.

### API outage

```text
docker compose stop api
 Container study-tracker-api-1 Stopping 
 Container study-tracker-api-1 Stopped 
curl -i --max-time 90 http://localhost:8080/api/tasks
HTTP/1.1 502 Bad Gateway
Server: nginx/1.31.8
Date: Thu, 17 Dec 2026 20:59:05 GMT
Content-Type: text/html
Content-Length: 157
Connection: keep-alive

<html>
<head><title>502 Bad Gateway</title></head>
<body>
<center><h1>502 Bad Gateway</h1></center>
<hr><center>nginx/1.31.8</center>
</body>
</html>
docker compose start api
 Container study-tracker-mongo-1 Waiting 
 Container study-tracker-mongo-1 Healthy 
 Container study-tracker-api-1 Starting 
 Container study-tracker-api-1 Started 

```

nginx returned 502 because it could not establish a working connection to the stopped API. After restarting the API, the saved task was accessible again.

### Browser refresh

I opened http://localhost:8080/courses/6b244a102854a81a6ad096ee through nginx and pressed Command + R. The Software Engineering page loaded again with its tasks at the same address.
