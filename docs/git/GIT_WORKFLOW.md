# Git Workflow

## Safety Rules

- Never reset or force-push published history.
- Never discard staged or unstaged work.
- Never commit `.env` or credential-bearing configuration.
- Verify the target branch and staged diff before every commit.
- Push only after explicit approval.

## Recommended Commit Workflow

1. Start from an approved base commit and create or select the target phase branch.
2. Stage only files belonging to that phase.
3. Check staged paths and diff.
4. Scan staged paths for secret names and credential values.
5. Commit with a descriptive conventional message.
6. Push the branch only after approval.

## Documentation Workflow

Documentation work is separate from application source code. It must be reviewed before Git organization begins.
