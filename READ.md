# PaySplit

PaySplit is a salary management and automated income allocation application that helps salaried individuals distribute their income into purpose-based Wallets and external Beneficiaries using configurable split rules.

The platform allows users to organise their financial commitments, automate salary allocations, monitor their balances and track transactions from one place.

## Note:  

I'm responsible for the frontend only, and I'm consuming the API endpoints I was given. The NIN and BVN identity checks fail on the dev backend. I tried several correct NIN and BVN details, and every attempt returned `IDENTITY_NOT_FOUND` (422), including when I called the endpoint directly in Swagger. The frontend sends the request as documented and displays the backend's response. My code is up to date, and the Profile Basics step works. The identity step needs working test NIN/BVN values or a fix on the backend.

## Project Overview

PaySplit is being developed as a frontend application integrated with a provided backend API.

The application supports two user roles:

### 1. Regular User

Regular users can:

- Create an account and verify their email.
- Complete profile setup and identity verification (KYC).
- Access a personalised financial dashboard.
- View their dedicated salary collection account and balance.
- Create and manage purpose-based Wallets.
- Add and manage external Beneficiaries.
- Create fixed-amount and percentage-based split rules.
- Set priorities for salary allocations.
- View split execution history.
- Track salary receipts, Wallet allocations and Beneficiary transfers.
- View transaction details and download available receipts and statements.
- Manage account settings and notification preferences.

### 2. Admin

Administrators have access to a separate dashboard for platform management.

Admin capabilities include:

- Secure administrator authentication.
- View platform statistics and registered users.
- Monitor user verification statuses.
- View salary transactions across the platform.
- Inspect individual user profiles and financial activities.
- View users' Wallets, Beneficiaries and split rules.
- Monitor split execution outcomes.
- Initiate test salary pay-ins for eligible users.
- Review the results of admin-initiated salary pay-ins.
- Manage administrator profile settings.

## Technology Stack

The project uses the following technologies:

| Technology | Purpose |
|---|---|
| React | Building the user interface and reusable components |
| JavaScript (ES6+) | Application logic and functionality |
| Vite | Development server and build tooling |
| Tailwind CSS | Styling and responsive design |

Additional libraries and tools will be documented as the application develops.

## Backend API

PaySplit integrates with the provided backend API for authentication and application functionality.

**API Base URL:**

`https://paysplit-be-dev-14573850302.europe-west1.run.app/api/v1`

**Example authentication endpoint:**

`POST /auth/signup`

The backend provides separate endpoints for regular user and administrator functionality.

API requests will be integrated into the frontend as the corresponding features are implemented.

## Getting Started

### Prerequisites

Ensure you have the following installed:

- Node.js
- npm
- Git

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/YOUR_USERNAME/paysplit.git
   ```

2. Navigate into the project directory:

   ```bash
   cd paysplit
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open the local URL displayed in your terminal.

### Environment Variables

Create a `.env` file in the project root when API configuration is added.

Example:

```env
VITE_API_BASE_URL=https://paysplit-be-dev-14573850302.europe-west1.run.app/api/v1
```

Do not commit private credentials, access tokens or secrets to the repository.

## Project Structure

The application will use a modular structure that separates pages, reusable components, layouts, API services and shared utilities.

```text
src/
├── assets/
├── components/
├── layouts/
├── pages/
│   ├── auth/
│   ├── user/
│   └── admin/
├── services/
├── hooks/
├── routes/
├── utils/
├── App.jsx
└── main.jsx
```

## Development Approach

The application is being developed with the following principles:

- **Component-based architecture:** Build reusable UI components to maintain consistency and reduce duplication.
- **Role-based access:** Separate regular user and administrator experiences.
- **API integration:** Connect application features to the provided backend services.
- **Responsive design:** Ensure the interface works across desktop, tablet and mobile devices.
- **Form validation:** Provide clear validation and actionable feedback.
- **Error handling:** Account for loading, empty, success and error states.
- **Maintainability:** Keep the code organised and easy to extend.

## Deployment

The application will be deployed using a free hosting platform.

**Live URL:** To be added.

## Project Status

Currently in development.

## Author

Developed as part of a Front-End Developer technical assessment.