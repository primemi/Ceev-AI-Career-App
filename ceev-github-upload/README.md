

Ceev — Serverless AI CV Parser & Career Tailoring PlatformLive Demo: https://dibbd1gpxcs6c.cloudfront.netCeev is a full-stack, event-driven serverless web application built on AWS. It transforms static PDF and DOCX resumes into structured cloud profiles, evaluates ATS compatibility across 64 specialized career tracks, generates complete job-tailored CVs (exportable to PDF and DOCX), and builds personalized AI Interview Preparation Kits grounded in the candidate's actual experience.Key FeaturesAutomated CV Parsing & Cloud Sync: Direct-to-S3 presigned uploads trigger an event-driven AWS Lambda parser that extracts personal details, summaries, work experience, skills, projects, education, and certifications into DynamoDB.64 Career Tracks & Live ATS Scoring: Real-time scoring across 9 industry categories—including Software Engineering, Cloud/DevOps & Security, Data & AI (Prompt, Agent, and LLM Engineering), Customer Support & Success, Product & Design, Sales & Marketing, Business & Finance, HR, and Healthcare/Legal—with instant inline editing.Full-CV Job Tailoring (PDF & DOCX Export): Rewrites your professional summary and work experience bullets to align with any pasted job description while preserving your header, contact details, core competencies, projects, education, and certifications. Export finished resumes in one click as PDF (jspdf) or DOCX (docx).AI Interview Preparation Kit: Generates role-specific Technical Questions, STAR Behavioral Prompts, and Gap-Defense Strategies with expandable sample answers and an interactive practice scratchpad.Clean, White-Labeled UI: Built with React, TypeScript, and Tailwind CSS with a polished, product-facing experience free of internal infrastructure jargon.AWS Serverless Architecture[ React + TypeScript + Vite SPA ]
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
Tech Stack & AWS ServicesLayerTechnology / ServiceResponsibilityFrontendReact, TypeScript, Vite, Tailwind CSSResponsive SPA, inline CV editor, live ATS scoring engine, and client-side PDF/DOCX export (jspdf, docx).Hosting & CDNAmazon S3 + Amazon CloudFrontGlobal static asset hosting with HTTPS and edge caching.AuthenticationAmazon CognitoUser sign-up, email verification, sign-in, and JWT token issuance.API LayerAmazon API Gateway (HTTP API)Secure REST endpoints protected by a Cognito JWT Authorizer and CORS policies.ComputeAWS Lambda (Python 3.12)Stateless microservices for presigned uploads, S3-triggered CV parsing (parse_cv), profile sync, CV tailoring (tailor_cv), and interview coaching (interview_prep).Generative AIAmazon BedrockUnstructured resume extraction, job-description matching, experience rewriting, and interview coaching via the Converse API.Storage & DatabaseAmazon S3 + Amazon DynamoDBPrivate resume storage in S3; structured user profiles and tailoring history in DynamoDB keyed by Cognito sub.Local DevelopmentPrerequisitesNode.js 18+An AWS account with Cognito, API Gateway, Lambda, S3, DynamoDB, and Bedrock configuredSetup# 1. Clone the repository
git clone https://github.com/primemi/<your-repo-name>.git
cd <your-repo-name>

# 2. Install dependencies
npm install

# 3. Create a .env file in the project root
VITE_API_URL=https://<your-api-id>.execute-api.us-east-1.amazonaws.com
VITE_COGNITO_USER_POOL_ID=<your-user-pool-id>
VITE_COGNITO_CLIENT_ID=<your-app-client-id>

# 4. Start the development server
npm run dev

# 5. Build for production
npm run build
Team & CollaboratorsGospel Kelechi Cajetan — @primemi | LinkedInCesar Nignan — @CesarNignanSheyiCloud — @SheyiCloudGbadegesin Testimony — @gbadegesintestimonyLicenseThis project is open source and available under the MIT License.