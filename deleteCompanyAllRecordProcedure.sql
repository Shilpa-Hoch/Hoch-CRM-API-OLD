DELIMITER $ $ CREATE PROCEDURE DeleteMultipleCompanyRecords(IN companyIds TEXT) BEGIN DECLARE done INT DEFAULT FALSE;

DECLARE tableName VARCHAR(255);

DECLARE cur CURSOR FOR
SELECT
    TABLE_NAME
FROM
    INFORMATION_SCHEMA.COLUMNS
WHERE
    COLUMN_NAME = 'companyId'
    AND TABLE_SCHEMA = DATABASE();

-- Uses the current database
DECLARE CONTINUE HANDLER FOR NOT FOUND
SET
    done = TRUE;

SET
    FOREIGN_KEY_CHECKS = 0;

-- Disable foreign key checks
OPEN cur;

read_loop: LOOP FETCH cur INTO tableName;

IF done THEN LEAVE read_loop;

END IF;

-- Dynamically delete records for multiple companyIds
SET
    @sql = CONCAT(
        'DELETE FROM `',
        tableName,
        '` WHERE companyId IN (',
        companyIds,
        ')'
    );

PREPARE stmt
FROM
    @sql;

EXECUTE stmt;

DEALLOCATE PREPARE stmt;

END LOOP;

CLOSE cur;

SET
    FOREIGN_KEY_CHECKS = 1;

-- Re-enable foreign key checks
END $ $ DELIMITER;

-- --  query for run above procedure
-- SET
--     SQL_SAFE_UPDATES = 0;
-- CALL DeleteMultipleCompanyRecords('5,6');
-- SET
--     SQL_SAFE_UPDATES = 1;
-- CALL DeleteMultipleUserRecords('1,2,3');