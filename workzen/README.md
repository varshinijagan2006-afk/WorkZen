# WorkZen — Team Task Management System

WorkZen is a full-stack Team Task Management System built with **Laravel 11** (REST API + Sanctum token authentication + MySQL 8) and **React 18** (Vite + Tailwind CSS + Axios + Recharts).

---

## Tech Stack

- **Backend (`workzen-api/`):** PHP 8.2+ (verified on PHP 8.4), Laravel 11, Eloquent ORM, MySQL 8, Laravel Sanctum
- **Frontend (`workzen-client/`):** React 18, Vite, React Router v6, Axios, Tailwind CSS, Recharts, lucide-react

---

## Prerequisites & Verification Commands

Make sure these tools are installed and available on your `PATH`:

| Software | Minimum Version | Verify Command |
| :--- | :--- | :--- |
| **PHP** | 8.2+ (8.3 / 8.4 recommended, with `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `curl`, `zip`, `intl`) | `php -v` and `php -m` |
| **Composer** | 2.x | `composer --version` |
| **Node.js & npm** | Node 18+ / npm 9+ | `node -v` and `npm -v` |
| **MySQL** | 8.0+ | `mysql --version` |

---

## Setup & Run Instructions

### 1. Create MySQL Databases

```sql
CREATE DATABASE IF NOT EXISTS workzen CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS workzen_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend Setup (`workzen-api/`)

```powershell
cd workzen/workzen-api
composer install
copy .env.example .env
php artisan key:generate
```

Edit `workzen-api/.env` and set your MySQL credentials (wrap passwords containing `#` or spaces in double quotes, e.g. `DB_PASSWORD="your_password"`):

```env
APP_NAME="WorkZen"
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=workzen
DB_USERNAME=root
DB_PASSWORD="your_password"
```

For local development only, run migrations and seed demo data. The seeder creates demo accounts with fixed development credentials; never run it in production.

```powershell
php artisan migrate --seed
```

Run PHPUnit feature & unit tests (uses `workzen_test` configured in `phpunit.xml`):

```powershell
php artisan test
```

Start the Laravel API server (`http://localhost:8000`):

```powershell
php artisan serve
```

### 3. Frontend Setup (`workzen-client/`)

```powershell
cd workzen/workzen-client
npm install
copy .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser.

For a production build check:

```powershell
npm run build
```

---

## Seeded Local Demo Data

The database seeder creates demo users and sample work data for local development. It uses fixed development credentials and must never be run in production. Do not use the seeded accounts in a production environment.

---

## API Endpoint List

Base URL: `http://localhost:8000/api` (send `Authorization: Bearer <token>` on protected routes).

### Health & Authentication
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API health status |
| `POST` | `/api/auth/register` | Public | Register a new member (`role` forced to `member`) |
| `POST` | `/api/auth/login` | Public (rate-limited: 5/min) | Authenticate & receive Sanctum token |
| `POST` | `/api/auth/logout` | Authenticated | Revoke current access token |
| `GET` | `/api/auth/me` | Authenticated | Get logged-in user profile (`GET /api/user` alias) |
| `PUT` / `PATCH` | `/api/auth/profile` | Authenticated | Update own name, email, or password |

### Users (Admin Only)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users` | Admin | List users (`?search=`, `?all=1`) |
| `POST` | `/api/users` | Admin | Create user (`admin` or `member`) |
| `GET` | `/api/users/{user}` | Admin | View user details |
| `PUT` / `PATCH` | `/api/users/{user}` | Admin | Update user details or role |
| `DELETE` | `/api/users/{user}` | Admin | Delete user (cannot delete self) |

### Teams
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/teams` | Authenticated | List all teams (Admin) or own teams (Member) |
| `GET` | `/api/teams/{team}` | Authenticated (`TeamPolicy`) | View team details and members |
| `POST` | `/api/teams` | Admin | Create a team |
| `PUT` / `PATCH` | `/api/teams/{team}` | Admin | Update a team |
| `DELETE` | `/api/teams/{team}` | Admin | Delete a team |
| `POST` | `/api/teams/{team}/members` | Admin | Add a member (`role`: `lead` or `member`) |
| `PUT` / `PATCH` | `/api/teams/{team}/members/{user}` | Admin | Change a team member's role |
| `DELETE` | `/api/teams/{team}/members/{user}` | Admin | Remove a member & unassign their team tasks |

### Tasks & Dashboard
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/tasks` | Authenticated | List tasks (`?search=`, `?status=`, `?priority=`, `?team=`, `?assignee=`, `?overdue=1`, `?sort_by=`, `?sort_dir=`, `?per_page=`) |
| `GET` | `/api/tasks/my` | Authenticated | List tasks assigned to current user (`GET /api/my-tasks` alias) |
| `POST` | `/api/tasks` | Authenticated (`TaskPolicy`) | Create task in own team (Member) or any team (Admin); assignee must belong to the team |
| `GET` | `/api/tasks/{task}` | Authenticated (`TaskPolicy`) | View task details + activity timeline |
| `PUT` / `PATCH` | `/api/tasks/{task}` | Admin | Full edit task & log activities |
| `DELETE` | `/api/tasks/{task}` | Admin | Delete task |
| `PATCH` | `/api/tasks/{task}/status` | Admin or Assignee | Update task status (`todo`, `in_progress`, `completed`) & log activity |
| `PATCH` | `/api/tasks/{task}/assign` | Admin | Reassign task to a team member & log activity |
| `GET` | `/api/dashboard/stats` | Authenticated | Totals, overdue count, chart breakdowns, per-user productivity, recent activity |

---

## Database ER Diagram

> Note: `overdue` is computed dynamically (`due_date < today AND status != completed`) and never stored as a database column.

```mermaid
erDiagram
    USERS ||--o{ TEAMS : "creates (created_by)"
    USERS ||--o{ TEAM_MEMBERS : "joins"
    TEAMS ||--o{ TEAM_MEMBERS : "has"
    TEAMS ||--o{ TASKS : "owns"
    USERS ||--o{ TASKS : "creates (created_by)"
    USERS ||--o{ TASKS : "assigned (assigned_to)"
    TASKS ||--o{ TASK_ACTIVITIES : "logs"
    USERS ||--o{ TASK_ACTIVITIES : "performs"

    USERS {
        bigint id PK
        string name
        string email UK
        string password
        enum role "admin|member"
        string avatar "nullable"
        timestamps created_at_updated_at
    }

    TEAMS {
        bigint id PK
        string name
        text description "nullable"
        bigint created_by FK
        timestamps created_at_updated_at
    }

    TEAM_MEMBERS {
        bigint id PK
        bigint team_id FK
        bigint user_id FK
        enum role "lead|member"
        timestamps created_at_updated_at
    }

    TASKS {
        bigint id PK
        bigint team_id FK
        bigint created_by FK
        bigint assigned_to FK "nullable"
        string title
        text description "nullable"
        enum priority "low|medium|high"
        enum status "todo|in_progress|completed"
        date start_date "nullable"
        date due_date "nullable"
        timestamp completed_at "nullable"
        timestamps created_at_updated_at
    }

    TASK_ACTIVITIES {
        bigint id PK
        bigint task_id FK
        bigint user_id FK
        string action
        text old_value "nullable"
        text new_value "nullable"
        timestamp created_at
    }
```
