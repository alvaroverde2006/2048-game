import functools
import http.server

handler = functools.partial(
    http.server.SimpleHTTPRequestHandler,
    directory="/Users/alvaroverdecamacho/Desktop/CLOUDE/2048-game",
)
http.server.test(HandlerClass=handler, port=8765, bind="127.0.0.1")
