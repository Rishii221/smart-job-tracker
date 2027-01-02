# Branch Strategy

## Proposed Branches

- `phase-1-backend-foundation`
- `phase-2-database-prisma`
- `phase-3-backend-api`
- `phase-4-backend-migration-api`
- `phase-4-frontend-integration`
- `phase-4g-final-verification`

## Dependency Rule

Each later branch should contain the completed work of all previous phases. Branches should be created linearly from the approved current base rather than from unrelated feature branches.

## Audit Findings

The Git audit found that `main` is an ancestor of `feat/backend-integration`, and the existing published commit history does not contain separate phase commits. Rewriting `7b11cf3` or earlier published commits would alter published history and is not recommended.

The safest organization is to preserve existing work and add new phase commits, subject to explicit Stage C approval.
