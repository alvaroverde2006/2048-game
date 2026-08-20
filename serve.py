import functools
import http.server
import pathlib

handler = functools.partial(
    http.server.SimpleHTTPRequestHandler,
    directory=pathlib.Path(__file__).resolve().parent,
)
http.server.test(HandlerClass=handler, port=8765, bind="127.0.0.1")
