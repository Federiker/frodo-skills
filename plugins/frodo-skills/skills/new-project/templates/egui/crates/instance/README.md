# %%snake%%_instance

One %%title%% at a time: a second start hands its file (if any) to the window
already open, which comes to the front, and ends without a window of its own.

- **`claim(name, file, wake)`** makes this start the first %%title%%, or hands
  `file` to the one running. It first tries to connect to the local socket
  `name`: if a %%title%% answers, the message is written and `Claim::Handed`
  is given (the start ends). Otherwise it listens on the socket
  (`Claim::First(Listening)`). Two starts at the same moment settle on one
  by the pipe's first-instance rule, the other finding it a moment later. A
  socket file left by a %%title%% that was killed (Unix, macOS) is found stale
  (the connection is refused) and taken over; a Windows pipe goes with its
  process.
- **`instance_name(app_id, user)`** is that name, per app and per user (a
  second user of the computer has a %%title%% of their own), with anything but
  letters, digits, dots and dashes made an underscore.
- **The socket** is a Windows named pipe (local only, the system's default
  access), a namespaced socket where the system has them, else a file in the
  temporary folder.
- **`Listening`** accepts on a thread of its own, reading each start on a
  thread of its own, so a connection that says nothing holds up none.
  `take()` gives what was handed, without waiting; `wake` is called from the
  thread as each is heard, so that a window that sleeps is asked to draw.
  Dropping it stops the listening and frees the socket.
- **The message** is one JSON line, `{"version":1,"file":"C:\\…\\Keeper.txt"}`
  (no `file` when the start had none), at most 64 KiB. A message of another
  version is taken as a start with no file, so the window still comes to the
  front without reading what it cannot; a line that is no message is ignored.
- **`Error`** says why it could not be done: the name, the hand-over, a path
  that is not text, the socket that cannot be listened on. The app then runs
  as it is, alone or not.

The app (`%%snake%%_app`, `src/run.rs`) claims before it opens its window,
and brings it to the front for each start it hears (`src/app.rs`).
