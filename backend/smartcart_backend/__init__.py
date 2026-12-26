"""Smart Cart Django backend package."""

# Allow Django's MySQL backend to use PyMySQL cleanly on Windows without C build tools.
try:
    import pymysql

    pymysql.install_as_MySQLdb()
except ImportError:
    pass
