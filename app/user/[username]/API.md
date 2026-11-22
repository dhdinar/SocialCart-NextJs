# Public user profiles

The page at `/user/{username}` uses the Spring backend configured by
`NEXT_PUBLIC_API_BASE_URL` in `app/lib/api.js`. The matching implementation is in
the neighboring `../ShopFlare` project (`PublicUserProfileController` and
`PublicUserProfileService`). Restart that backend for local use, or deploy its
changes before using these routes against the hosted API. No database migration
or new credentials are required.

| Method | Endpoint | Authentication | Result |
| --- | --- | --- | --- |
| GET | `/api/users/{username}` | Public | Public identity, role, post/following counts, optional shop link |
| GET | `/api/users/{username}/posts?page=0&size=12` | Public; optional Bearer JWT | Spring page of this author's existing `PostResponse` records |
| GET | `/api/users/{username}/following?page=0&size=12` | Public | Spring page of shops this specific user follows |

Profile response:

```json
{
  "id": 17,
  "username": "karim",
  "role": "USER",
  "postCount": 9,
  "followingCount": 4,
  "shopUsername": null,
  "shopName": null
}
```

Both activity endpoints return `content`, `number`, `size`, `totalElements`,
`totalPages`, and `last`. They sort by `createdAt DESC, id DESC`, use zero-based
page numbers, and accept sizes from 1 to 100. Invalid pagination returns 400;
missing or disabled users return 404.

Following entries include `shopId`, `username` (the shop owner's username),
`shopName`, `description`, `logoUrl`, `verified`, `followersCount`, and `followedAt`.
The requested username determines whose following list is returned; the viewer's
JWT does not substitute their own list.

Public responses omit email, password, orders, saved items, and other private
account data. Post responses retain personalized like/save flags when a valid
viewer JWT is present. Account details remain at authenticated `GET /api/user`.

Shop follow buttons reuse the existing authenticated
`POST /api/shops/{shopUsername}/follow`,
`DELETE /api/shops/{shopUsername}/follow`, and
`GET /api/shops/{shopUsername}/follow/status` endpoints. Following your own shop
is not offered. Follow changes refresh your own profile counts and following
list. User-to-user following is not part of the existing relationship model.
