# Brief (summary)

A short summary of the brief Caseflow was built against, rewritten in our own words. The original text is not published here, and its dates and hand-in steps are left out.

## The product

A small, lightweight CRM for the intake team of a law firm, deployed so that other people can use it. Care, usability and detail matter more than feature count.

## Features asked for

- **Contacts list** that can be searched, sorted and narrowed to one status: Lead, Active or Closed.
- **Contact detail** with the contact's fields, its notes and a timeline of what happened to it.
- **Create and edit forms** that validate input and say plainly what is wrong.
- **Pipeline board** with a column for each status, where a contact can be moved to a different one.
- **States:** no screen is left without a loading, an empty and an error state.

## Constraints

- Any current framework is acceptable, with a preference for React or Next.js.
- The backend can be mocked, kept in the browser's local storage, or hosted on a free service (Supabase is the example given).
- Data has to survive a page reload.
- Responsive: good on a desktop screen and still workable on a phone.
- AI tools are allowed, as long as the author understands every line and can explain it.
- UI or copy that looks generically AI-made is marked down.

## Deliverables

- A live, fully working deployment on Vercel that a reviewer can open and use. Nothing else is looked at without it.
- A GitHub repository whose history shows the work in meaningful commits, not one squashed commit.
- A README no longer than a page. It covers how the components are organised and where state lives, why the main UI and UX choices were made, one trade-off plus what would come next given more time, and how AI was used.

## What counts

- **UX and visual judgement:** how clear the layout, spacing and hierarchy are, and how states are handled.
- **Code quality:** how the code is organised and named, what is reused, and how types are used.
- **Product sense:** which features came first, and why.
- **Communication:** how well the technical choices are explained, in writing and in conversation.
