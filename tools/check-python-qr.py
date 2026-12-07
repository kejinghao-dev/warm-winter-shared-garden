import importlib

for name in ("qrcode", "segno", "PIL", "sqlite3", "cv2"):
    try:
        module = importlib.import_module(name)
        print(name, "OK", getattr(module, "__version__", ""))
    except Exception as error:
        print(name, "MISSING", type(error).__name__)
