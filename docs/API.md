# FlowMitra API Documentation

**Module 1 — Farmer Management and Data**

Base URL:

```text
http://127.0.0.1:8000/api/v1
```

All endpoints are prefixed with `/api/v1`.

---

## 1. Authentication

Farmer registration and login do not require authentication. All other endpoints require a valid JWT access token.

For protected endpoints, include this HTTP header:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

After logging in, use the returned `access_token`.

### 1.1 Register Farmer

**POST** `/farmers/register`

Registers a new farmer.

Request body:

```json
{
  "full_name": "Rahul Patil",
  "phone_number": "9876543210",
  "password": "Rahul@123",
  "village": "Shahapur"
}
```

Validation:
- `full_name`: 2–100 characters.
- `phone_number`: 10–15 characters.
- `password`: Minimum 8 characters.
- `village`: 2–100 characters.

Success response — `201 Created`:

```json
{
  "farmer_id": 1,
  "full_name": "Rahul Patil",
  "phone_number": "9876543210",
  "village": "Shahapur"
}
```

Possible errors:
- `409 Conflict` — Phone number already registered.
- `422 Unprocessable Entity` — Invalid request data.

### 1.2 Login Farmer

**POST** `/farmers/login`

Authenticates a farmer and returns a JWT access token.

Request body:

```json
{
  "phone_number": "9876543210",
  "password": "Rahul@123"
}
```

Success response — `200 OK`:

```json
{
  "access_token": "<JWT_TOKEN>",
  "token_type": "bearer",
  "farmer": {
    "farmer_id": 1,
    "full_name": "Rahul Patil",
    "phone_number": "9876543210",
    "village": "Shahapur"
  }
}
```

Possible errors:
- `401 Unauthorized` — Invalid phone number or password.
- `422 Unprocessable Entity` — Invalid request data.

**Important:** Passwords are hashed before storage and are never returned in API responses.

---

## 2. Plot Management

All plot endpoints require authentication.

### 2.1 Create Plot

**POST** `/plots/`

Registers a new agricultural plot for the authenticated farmer.

Request body:

```json
{
  "plot_name": "North Field",
  "village": "Shahapur",
  "area_acres": 2.5,
  "crop_type": "Rice",
  "sowing_date": "2026-11-15",
  "last_irrigation_date": "2026-12-20"
}
```

Success response — `201 Created`:

```json
{
  "plot_id": 1,
  "farmer_id": 1,
  "plot_name": "North Field",
  "village": "Shahapur",
  "area_acres": 2.5,
  "crop_type": "Rice",
  "sowing_date": "2026-11-15",
  "last_irrigation_date": "2026-12-20"
}
```

Validation:
- `area_acres` must be greater than zero.
- Dates must use `YYYY-MM-DD`.
- `last_irrigation_date` is optional.

### 2.2 Get My Plots

**GET** `/plots/`

Returns all plots belonging to the authenticated farmer.

Success response — `200 OK`:

```json
[
  {
    "plot_id": 1,
    "farmer_id": 1,
    "plot_name": "North Field",
    "village": "Shahapur",
    "area_acres": 2.5,
    "crop_type": "Rice",
    "sowing_date": "2026-11-15",
    "last_irrigation_date": "2026-12-20"
  }
]
```

Returns an empty array if no plots exist.

### 2.3 Get Plot by ID

**GET** `/plots/{plot_id}`

Returns a specific plot belonging to the authenticated farmer.

Example:

```text
GET /plots/1
```

Possible errors:
- `404 Not Found` — Plot does not exist or does not belong to the authenticated farmer.

### 2.4 Delete Plot

**DELETE** `/plots/{plot_id}`

Deletes a plot belonging to the authenticated farmer.

Example:

```text
DELETE /plots/1
```

Success response — `200 OK`:

```json
{
  "message": "Plot deleted successfully"
}
```

Possible errors:
- `404 Not Found` — Plot not found.

---

## 3. Water Source Management

Water sources represent shared community resources such as canals and wells.

**Important integration detail:** Water sources are associated with a village. Authenticated farmers can view all water sources registered in their village, not just the ones they created.

All endpoints require authentication.

### 3.1 Create Water Source

**POST** `/water-sources/`

Registers a shared canal or well.

Request body:

```json
{
  "source_name": "Shahapur Community Canal",
  "source_type": "canal",
  "total_capacity_litres": 100000,
  "available_water_litres": 75000
}
```

Supported `source_type` values:
- `canal`
- `well`

The village and creator ID are automatically taken from the authenticated farmer's profile.

Success response — `201 Created`:

```json
{
  "source_id": 1,
  "created_by": 1,
  "source_name": "Shahapur Community Canal",
  "source_type": "canal",
  "village": "Shahapur",
  "total_capacity_litres": 100000,
  "available_water_litres": 75000
}
```

Validation:
- Total capacity must be greater than zero.
- Available water cannot be negative.
- Available water cannot exceed total capacity.
- Water quantities are measured in litres.

Possible errors:
- `400 Bad Request` — Available water exceeds total capacity.
- `422 Unprocessable Entity` — Invalid request data.

### 3.2 Get Village Water Sources

**GET** `/water-sources/`

Returns all registered water sources in the authenticated farmer's village.

Success response — `200 OK`:

```json
[
  {
    "source_id": 1,
    "created_by": 1,
    "source_name": "Shahapur Community Canal",
    "source_type": "canal",
    "village": "Shahapur",
    "total_capacity_litres": 100000,
    "available_water_litres": 75000
  }
]
```

Returns an empty array if no water sources are registered in the village.

### 3.3 Update Water Availability

**PATCH** `/water-sources/{source_id}/availability`

Updates the available water quantity of a registered source.

Request body:

```json
{
  "available_water_litres": 65000
}
```

Success response — `200 OK`:

```json
{
  "source_id": 1,
  "created_by": 1,
  "source_name": "Shahapur Community Canal",
  "source_type": "canal",
  "village": "Shahapur",
  "total_capacity_litres": 100000,
  "available_water_litres": 65000
}
```

Possible errors:
- `400 Bad Request` — Available water exceeds total capacity.
- `403 Forbidden` — Only the source creator can update its availability.
- `404 Not Found` — Water source not found in the farmer's village.
- `422 Unprocessable Entity` — Invalid request data.

---

## 4. Complaint Management

All complaint endpoints require authentication.

### 4.1 Submit Complaint

**POST** `/complaints/`

Allows a farmer to submit a complaint.

Request body:

```json
{
  "category": "Water shortage",
  "description": "Insufficient water is reaching my agricultural plot."
}
```

The category is a string. Example categories used by the frontend include:
- Water shortage
- Unfair allocation
- Canal maintenance
- Other

The description must contain at least 5 characters.

Success response — `201 Created`:

```json
{
  "complaint_id": 1,
  "farmer_id": 1,
  "category": "Water shortage",
  "description": "Insufficient water is reaching my agricultural plot.",
  "status": "pending",
  "created_at": "2026-12-25T12:00:00"
}
```

### 4.2 Get My Complaints

**GET** `/complaints/`

Returns all complaints submitted by the authenticated farmer.

Success response — `200 OK`:

```json
[
  {
    "complaint_id": 1,
    "farmer_id": 1,
    "category": "Water shortage",
    "description": "Insufficient water is reaching my agricultural plot.",
    "status": "pending",
    "created_at": "2026-12-25T12:00:00"
  }
]
```

Returns an empty array if the farmer has not submitted any complaints.

---

## 5. Change Request Management

All change request endpoints require authentication.

### 5.1 Submit Change Request

**POST** `/change-requests/`

Allows a farmer to request a change related to irrigation or water scheduling.

Request body:

```json
{
  "plot_id": 1,
  "request_type": "Schedule change",
  "description": "Requesting a change in my irrigation schedule.",
  "requested_date": "2026-12-28"
}
```

Fields:
- `plot_id`: Optional. Must refer to a plot owned by the authenticated farmer.
- `request_type`: Type of change requested.
- `description`: Minimum 5 characters.
- `requested_date`: Optional date in `YYYY-MM-DD` format.

Success response — `201 Created`:

```json
{
  "request_id": 1,
  "farmer_id": 1,
  "plot_id": 1,
  "request_type": "Schedule change",
  "description": "Requesting a change in my irrigation schedule.",
  "requested_date": "2026-12-28",
  "status": "pending",
  "created_at": "2026-12-25T12:00:00"
}
```

`plot_id` and `requested_date` may be `null`.

Possible errors:
- `404 Not Found` — Referenced plot does not exist or does not belong to the farmer.
- `422 Unprocessable Entity` — Invalid request data.

### 5.2 Get My Change Requests

**GET** `/change-requests/`

Returns all change requests submitted by the authenticated farmer.

Success response — `200 OK`:

```json
[
  {
    "request_id": 1,
    "farmer_id": 1,
    "plot_id": 1,
    "request_type": "Schedule change",
    "description": "Requesting a change in my irrigation schedule.",
    "requested_date": "2026-12-28",
    "status": "pending",
    "created_at": "2026-12-25T12:00:00"
  }
]
```

Returns an empty array if no requests exist.

---

## 6. Common HTTP Status Codes

| Status Code | Meaning |
|---|---|
| 200 | Request successful |
| 201 | Resource created successfully |
| 400 | Invalid operation or business rule violation |
| 401 | Missing or invalid authentication |
| 403 | Authenticated user does not have permission |
| 404 | Requested resource not found |
| 409 | Duplicate phone number |
| 422 | Request validation failed |
| 500 | Internal server error |

---

## 7. Integration Notes for Team Members

### Authentication

- Register and login through the farmer endpoints.
- Store the returned JWT `access_token`.
- Include `Authorization: Bearer <token>` in protected API requests.
- The token currently expires after 60 minutes.

### For Module 2 — Crop Intelligence and Weather

Useful endpoints:
- `GET /plots/` — Retrieve the authenticated farmer's plots.
- `GET /plots/{plot_id}` — Retrieve an individual plot.

Useful plot fields:
- `crop_type`
- `area_acres`
- `sowing_date`
- `last_irrigation_date`
- `village`

These fields can be used for crop growth-stage and irrigation-demand calculations.

### For Module 3 — Water Allocation and Fairness

Useful endpoints:
- `GET /water-sources/` — Retrieve shared water sources in the farmer's village.
- `GET /plots/` — Retrieve the farmer's plots.

Useful water source fields:
- `source_id`
- `source_type`
- `total_capacity_litres`
- `available_water_litres`
- `village`

Water quantities are represented in litres.

### For Module 4 — Scheduling and Community

Useful endpoints:
- `GET /plots/` — Retrieve farmer plot information.
- `GET /water-sources/` — Retrieve community water resources.
- `POST /complaints/` and `GET /complaints/` — Submit and view complaints.
- `POST /change-requests/` and `GET /change-requests/` — Submit and view irrigation-related change requests.

**Note:** Complaint and change-request submission and listing are implemented in Module 1. Processing, approval, rejection and status updates will need to be coordinated with the relevant module.

---

## 8. Interactive API Testing

FastAPI provides Swagger UI for testing all registered endpoints.

Start the backend:

```bash
cd backend
source venv/bin/activate
python -m uvicorn app.main:app --reload
```

Open:

[http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

To test protected endpoints:
1. Register or log in using the farmer endpoints.
2. Copy the returned `access_token`.
3. Click the **Authorize** button in Swagger UI.
4. Enter the token and authorize.
5. Test the protected endpoints.

---

**Documentation maintained as part of FlowMitra — Module 1: Farmer Management and Data.**

## Automatic schedule generation and coordinator approval

- `POST /api/v1/allocations/run` now creates the allocation round and a **draft** irrigation schedule in the same backend workflow. Optional scheduling inputs: `schedule_date` (`YYYY-MM-DD`), `schedule_day_start_time`, `schedule_day_end_time`, and `canal_capacity_litres_per_hour`. Defaults: current India date, `06:00`–`18:00`, and `1500` L/hour.
- `GET /api/v1/schedule/round/{round_id}` returns the generated draft for coordinator review.
- `POST /api/v1/schedule/round/{round_id}/publish` approves and publishes the draft. A conflicting already-published/confirmed schedule causes HTTP 409 instead of silently overwriting it.
- `GET /api/v1/schedule/my-turns` returns only published/confirmed/completed/missed turns; drafts remain hidden from farmers.

The delivery rate is a coordinator-provided prototype input, not a live canal sensor measurement. Coordinator-only endpoints are not yet protected by a backend coordinator role in this prototype; do not expose this API publicly without adding server-side role authorization.
