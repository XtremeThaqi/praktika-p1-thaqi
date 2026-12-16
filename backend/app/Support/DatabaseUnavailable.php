<?php

namespace App\Support;

use Illuminate\Database\LostConnectionDetector;
use PDOException;
use Throwable;

/**
 * Recognises exceptions that mean "the database cannot be reached" (network,
 * TLS, DNS, credentials or a timeout), as opposed to ordinary query errors.
 */
class DatabaseUnavailable
{
    /** MySQL client/server error codes that mean no usable connection. */
    private const CONNECTION_ERROR_CODES = '1044|1045|1049|2002|2003|2005|2006|2013|2026|2054|2055';

    public static function causedBy(Throwable $exception): bool
    {
        $detector = new LostConnectionDetector;

        for ($e = $exception; $e !== null; $e = $e->getPrevious()) {
            if ($detector->causedByLostConnection($e)) {
                return true;
            }

            $message = $e->getMessage();

            if (preg_match('/SQLSTATE\[(HY000|08\w{3})\] \[('.self::CONNECTION_ERROR_CODES.')\]/', $message)) {
                return true;
            }

            // TiDB Cloud rejects non-TLS connections with its generic error 1105.
            if (str_contains($message, 'Connections using insecure transport are prohibited')) {
                return true;
            }

            if ($e instanceof PDOException && str_starts_with((string) $e->getCode(), '08')) {
                return true;
            }
        }

        return false;
    }
}
