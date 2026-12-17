// Answers for www.typey-type.com only. A separate Worker keeps the game's own requests free of redirect work:
// the game's pages are static assets that never wake its Worker.
export default {
  fetch(request: Request): Response {
    const { pathname, search } = new URL(request.url);
    return Response.redirect(`https://typey-type.com${pathname}${search}`, 301);
  },
};
