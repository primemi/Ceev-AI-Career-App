# Ceev — Serverless AI CV Parser & Career Tailoring Platform

[![Live Demo](https://img.shields.io/badge/Live%20Demo-CloudFront-orange)](https://dibbd1gpxcs6c.cloudfront.net)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](#license)
![AWS](https://img.shields.io/badge/Built%20on-AWS%20Serverless-232F3E)
![React](https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-61DAFB)

**Live demo:** https://dibbd1gpxcs6c.cloudfront.net

Ceev is a full-stack, event-driven serverless web application built on AWS. It turns static PDF and DOCX resumes into structured cloud profiles, scores them for ATS (Applicant Tracking System) compatibility across 64 career tracks, rewrites them to match any job description, and generates personalized interview preparation kits grounded in the candidate's real experience.

---

## Table of Contents

1. [What Ceev Does](#what-ceev-does)
2. [Key Features](#key-features)
3. [How It Works (User Flow)](#how-it-works-user-flow)
4. [Architecture](#architecture)
5. [Tech Stack](#tech-stack)
6. [API Reference](#api-reference)
7. [Data Model](#data-model)
8. [Local Development](#local-development)
9. [AWS Setup Guide](#aws-setup-guide)
10. [Security](#security)
11. [Troubleshooting](#troubleshooting)
12. [Roadmap](#roadmap)
13. [Team & Collaborators](#team--collaborators)
14. [License](#license)

---

## What Ceev Does

Job seekers often maintain one generic resume and send it everywhere. Ceev solves three problems:

| Problem | How Ceev solves it |
|---|---|
| Resumes are unstructured files | Parses PDF/DOCX into a structured profile stored in the cloud |
| Candidates don't know how well they fit a role | Scores the profile against 64 career tracks with live ATS feedback |
| Tailoring a CV per job is slow | Rewrites the summary and experience bullets to match a pasted job description, then exports to PDF or DOCX |
| Interview prep is generic | Builds role-specific questions and answers from the candidate's actual experience |

---

## Key Features

### 1. Automated CV Parsing & Cloud Sync
- Direct-to-S3 uploads using **presigned URLs** (files never pass through your API servers).
- An **S3 event trigger** invokes the `parse_cv` Lambda automatically after upload.
- Extracts: personal details, professional summary, work experience, skills, projects, education, and certifications.
- Saves the structured result to **DynamoDB**, keyed by the user's Cognito ID.

### 2. 64 Career Tracks & Live ATS Scoring
- Real-time scoring across **9 industry categories**:
  - Software Engineering
  - Cloud / DevOps & Security
  - Data & AI (Prompt, Agent, and LLM Engineering)
  - Customer Support & Success
  - Product & Design
  - Sales & Marketing
  - Business & Finance
  - HR
  - Healthcare / Legal
- **Instant inline editing**: change any field and the score updates immediately.

### 3. Full-CV Job Tailoring (PDF & DOCX Export)
- Paste any job description.
- Rewrites your **professional summary** and **work experience bullets** to align with the role.
- **Preserves** your header, contact details, core competencies, projects, education, and certifications.
- One-click export to **PDF** (`jspdf`) or **DOCX** (`docx`).

### 4. AI Interview Preparation Kit
- **Technical Questions** specific to the target role.
- **STAR Behavioral Prompts** (Situation, Task, Action, Result).
- **Gap-Defense Strategies** for skills or experience the job requires that your CV lacks.
- Expandable **sample answers** and an interactive **practice scratchpad**.

### 5. Clean, White-Labeled UI
- React, TypeScript, and Tailwind CSS.
- Product-facing experience with no internal infrastructure jargon.

---

## How It Works (User Flow)

1. **Sign up / sign in** through Amazon Cognito (email verification required).
2. **Upload a resume** (PDF or DOCX). The browser requests a presigned URL and uploads directly to S3.
3. **Automatic parsing**: S3 triggers `parse_cv`, which calls Amazon Bedrock to extract structured data and saves it to DynamoDB.
4. **Review and edit** the parsed profile in the inline editor. Changes sync through `PUT /profile`.
5. **Check ATS score** for a chosen career track.
6. **Tailor your CV**: paste a job description and receive a rewritten CV. Export as PDF or DOCX.
7. **Generate an interview kit** for the same role and practice your answers.

---

## Architecture

```text
[ React + TypeScript + Vite SPA ]
        │  Hosted on Amazon S3 + Amazon CloudFront (HTTPS)
        │
        ├──► Auth: Amazon Cognito (JWT Access / ID Tokens)
        │
        └──► API: Amazon API Gateway (HTTP API + Cognito JWT Authorizer)
                    │
                    ├── POST /upload-url ──────► Lambda (generate_upload_url) ──► Presigned URL
                    │                                                                  │
                    │                                              Direct PUT (PDF/DOCX)▼
                    │                                                      Amazon S3 (Uploads)
                    │                                                                  │
                    │                                                        S3 Event Trigger
                    │                                                                  ▼
                    │                                                       Lambda (parse_cv)
                    │                                                      ├──► Amazon Bedrock
                    │                                                      └──► Amazon DynamoDB
                    │
                    ├── GET/PUT /profile ──────► Lambda (profile sync) ────────► Amazon DynamoDB
                    │
                    ├── POST /tailor ──────────► Lambda (tailor_cv) ───────────► Amazon Bedrock + DynamoDB
                    │
                    └── POST /interview-prep ──► Lambda (interview_prep) ──────► Amazon Bedrock + DynamoDB
```

### Design Principles
- **Serverless and event-driven**: no servers to manage; compute runs only when needed.
- **Direct-to-S3 uploads**: keeps large files out of API Gateway and Lambda payload limits.
- **Asynchronous parsing**: upload and parsing are decoupled through S3 events.
- **Per-user data isolation**: every record is keyed by the Cognito `sub` claim from the verified JWT.
- **Grounded AI output**: prompts to Bedrock include the candidate's real profile data so tailoring and interview answers reflect actual experience.

---

## Tech Stack

| Layer | Technology / Service | Responsibility |
|---|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS | Responsive SPA, inline CV editor, live ATS scoring engine, client-side PDF/DOCX export (`jspdf`, `docx`) |
| Hosting & CDN | Amazon S3 + Amazon CloudFront | Global static asset hosting with HTTPS and edge caching |
| Authentication | Amazon Cognito | Sign-up, email verification, sign-in, JWT issuance |
| API Layer | Amazon API Gateway (HTTP API) | Secure REST endpoints protected by a Cognito JWT authorizer and CORS policies |
| Compute | AWS Lambda (Python 3.12) | Presigned uploads, S3-triggered parsing (`parse_cv`), profile sync, tailoring (`tailor_cv`), interview coaching (`interview_prep`) |
| Generative AI | Amazon Bedrock (Converse API) | Resume extraction, job-description matching, experience rewriting, interview coaching |
| Storage & Database | Amazon S3 + Amazon DynamoDB | Private resume storage; structured profiles and tailoring history keyed by Cognito `sub` |

---

## API Reference

All endpoints require a valid Cognito JWT in the `Authorization` header:

```http
Authorization: Bearer <access_or_id_token>
```

> The request and response shapes below are illustrative. Adjust the field names to match your Lambda implementations.

| Method | Endpoint | Lambda | Purpose |
|---|---|---|---|
| `POST` | `/upload-url` | `generate_upload_url` | Returns a presigned S3 URL for a direct PDF/DOCX upload |
| `GET` | `/profile` | profile sync | Fetches the signed-in user's parsed profile |
| `PUT` | `/profile` | profile sync | Saves edits made in the inline editor |
| `POST` | `/tailor` | `tailor_cv` | Returns a CV tailored to a pasted job description |
| `POST` | `/interview-prep` | `interview_prep` | Returns technical questions, STAR prompts, and gap-defense strategies |

### Example: request an upload URL

```http
POST /upload-url
Content-Type: application/json

{
  "fileName": "resume.pdf",
  "contentType": "application/pdf"
}
```

```json
{
  "uploadUrl": "https://<bucket>.s3.amazonaws.com/...",
  "key": "uploads/<cognito-sub>/resume.pdf"
}
```

Then upload the file directly with `PUT` to `uploadUrl`, using the same `Content-Type`.

### Example: tailor a CV

```http
POST /tailor
Content-Type: application/json

{
  "jobDescription": "We are hiring a Cloud Engineer with AWS, Terraform..."
}
```

```json
{
  "summary": "Rewritten professional summary...",
  "experience": [
    {
      "company": "Company A",
      "title": "Role",
      "bullets": ["Rewritten bullet 1", "Rewritten bullet 2"]
    }
  ]
}
```

---

## Data Model

Profiles and tailoring history live in DynamoDB, keyed by Cognito `sub`. A suggested layout (adjust to match your table design):

| Attribute | Type | Description |
|---|---|---|
| `userId` (partition key) | String | Cognito `sub` |
| `recordType` (sort key, optional) | String | e.g. `PROFILE`, `TAILORED#<timestamp>` |
| `personalDetails` | Map | Name, email, phone, location, links |
| `summary` | String | Professional summary |
| `experience` | List | Roles, companies, dates, bullets |
| `skills` | List | Core competencies and technical skills |
| `projects` | List | Project names and descriptions |
| `education` | List | Institutions, degrees, dates |
| `certifications` | List | Certification names and issuers |
| `updatedAt` | String | ISO 8601 timestamp |

---

## Local Development

### Prerequisites
- **Node.js 18+** and npm
- An **AWS account** with these already configured: Cognito, API Gateway, Lambda, S3, DynamoDB, and Bedrock (see the [AWS Setup Guide](#aws-setup-guide))

### Setup

```bash
# 1. Clone the repository
git clone https://github.com/primemi/<your-repo-name>.git
cd <your-repo-name>

# 2. Install dependencies
npm install

# 3. Create a .env file in the project root (see table below)

# 4. Start the development server
npm run dev

# 5. Build for production
npm run build
```

### Environment Variables

Create a `.env` file in the project root:

```env
VITE_API_URL=https://<your-api-id>.execute-api.us-east-1.amazonaws.com
VITE_COGNITO_USER_POOL_ID=<your-user-pool-id>
VITE_COGNITO_CLIENT_ID=<your-app-client-id>
```

| Variable | Where to find it |
|---|---|
| `VITE_API_URL` | API Gateway console → your HTTP API → **Invoke URL** |
| `VITE_COGNITO_USER_POOL_ID` | Cognito console → your user pool → **User pool ID** |
| `VITE_COGNITO_CLIENT_ID` | Cognito console → your user pool → **App integration → App client list** |

> Never commit `.env` to Git. Add it to `.gitignore`.

### Deploying the Frontend

```bash
npm run build

# Upload the build output to your S3 hosting bucket
aws s3 sync dist/ s3://<your-frontend-bucket> --delete

# Invalidate the CloudFront cache so users get the latest version
aws cloudfront create-invalidation --distribution-id <your-distribution-id> --paths "/*"
```

---

## AWS Setup Guide

A high-level checklist for standing up the backend. Everything below is in a single region (the examples use `us-east-1`).

1. **Amazon Cognito**
   - Create a user pool with email sign-in and email verification.
   - Create an app client (no client secret for a browser SPA).
2. **Amazon S3**
   - One **private** bucket for resume uploads (block all public access).
   - Add a CORS rule allowing `PUT` from your CloudFront domain and `http://localhost:5173` for development.
   - One bucket for the frontend, served through CloudFront.
3. **Amazon DynamoDB**
   - Create the profiles table with `userId` as the partition key (on-demand capacity is a good default).
4. **Amazon Bedrock**
   - Request access to the foundation model you use, in the same region as your Lambdas.
5. **AWS Lambda (Python 3.12)**
   - Deploy `generate_upload_url`, `parse_cv`, profile sync, `tailor_cv`, and `interview_prep`.
   - Increase timeouts for `parse_cv`, `tailor_cv`, and `interview_prep`, since Bedrock calls can take several seconds.
   - Configure the S3 **ObjectCreated** event on the uploads bucket to invoke `parse_cv`.
6. **IAM (least privilege)**
   - `generate_upload_url`: `s3:PutObject` on the uploads bucket.
   - `parse_cv`: `s3:GetObject`, `bedrock: InvokeModel` (or Converse), `dynamodb: PutItem`/`UpdateItem`.
   - Profile sync: `dynamodb: GetItem`/`PutItem`/`UpdateItem`.
   - `tailor_cv` and `interview_prep`: Bedrock invoke plus DynamoDB read/write.
7. **Amazon API Gateway (HTTP API)**
   - Create the routes from the [API Reference](#api-reference).
   - Attach a **JWT authorizer** pointing at your Cognito user pool and app client.
   - Enable CORS for your CloudFront domain and `http://localhost:5173`.
8. **Amazon CloudFront**
   - Point a distribution at the frontend bucket (use Origin Access Control).
   - Set the default root object to `index.html`, and map 403/404 errors to `/index.html` so client-side routing works.

---

## Security

- **Authentication**: all API routes sit behind a Cognito JWT authorizer.
- **Data isolation**: Lambdas read the user ID from the verified token claims, never from the request body.
- **Private storage**: resumes live in a private S3 bucket and are only reachable through short-lived presigned URLs.
- **Least privilege**: each Lambda has its own IAM role with only the permissions it needs.
- **Transport security**: HTTPS enforced through CloudFront and API Gateway.
- **Secrets**: no API keys in the frontend; the `VITE_*` values are public identifiers, not secrets.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Upload fails with a CORS error | S3 bucket CORS missing your origin | Add your CloudFront and localhost origins to the bucket CORS rule |
| `401 Unauthorized` from the API | Expired or missing token, or wrong authorizer audience | Sign in again; confirm the authorizer uses the correct user pool and app client ID |
| Profile never appears after upload | S3 event trigger not configured, or `parse_cv` errored | Check the S3 event notification and the `parse_cv` CloudWatch logs |
| `AccessDeniedException` from Bedrock | Model access not enabled, or wrong region | Enable model access in the Bedrock console in the Lambda's region |
| Tailor or interview request times out | Lambda timeout too low | Increase the Lambda timeout (and keep the API Gateway integration timeout in mind) |
| Blank page after refresh on a sub-route | CloudFront not rewriting 403/404 to `index.html` | Add custom error responses mapping to `/index.html` with status 200 |

---

## Roadmap

- [ ] Multiple saved CV versions per user
- [ ] Tailoring history view with side-by-side comparison
- [ ] Cover letter generation
- [ ] Additional export templates
- [ ] Automated tests and CI/CD pipeline
- [ ] Infrastructure as Code (AWS SAM, CDK, or Terraform)

*(Edit this list to reflect your real plans.)*

---

## Team & Collaborators

| Name | GitHub |
|---|---|
| Gospel Kelechi Cajetan | [@primemi](https://github.com/primemi) · LinkedIn |
| Cesar Nignan | [@CesarNignan](https://github.com/CesarNignan) |
| SheyiCloud | [@SheyiCloud](https://github.com/SheyiCloud) |
| Gbadegesin Testimony | [@gbadegesintestimony](https://github.com/gbadegesintestimony) |

---

## License

This project is open source and available under the [MIT License](LICENSE).
