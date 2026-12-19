-- =====================================================================
-- NestWise - Smart Apartment Marketplace | Complete DBMS Script
-- Shourya Rajpoot | Roll No. 2510992984 | Section G11
-- For MySQL 8 / MySQL Workbench. Run the whole file from the top.
-- WARNING: the next statement DELETES any existing NestWise database.
-- =====================================================================
DROP DATABASE IF EXISTS NestWise;
CREATE DATABASE NestWise;
USE NestWise;
SET SQL_SAFE_UPDATES = 0;

-- ===================== PHASE 2 / 3: TABLES ===========================
CREATE TABLE User (
  User_ID INT PRIMARY KEY,
  Name VARCHAR(100) NOT NULL,
  Email VARCHAR(255) NOT NULL UNIQUE,
  Phone VARCHAR(20),
  Password VARCHAR(255) NOT NULL,
  User_Type VARCHAR(20) NOT NULL,
  Account_Status VARCHAR(20) NOT NULL DEFAULT 'active',
  CHECK (User_Type IN ('buyer','renter','owner','admin')),
  CHECK (Account_Status IN ('active','inactive'))
);

CREATE TABLE Location (
  Location_ID INT PRIMARY KEY,
  Address VARCHAR(255) NOT NULL,
  Area VARCHAR(100),
  City VARCHAR(100) NOT NULL,
  State VARCHAR(100) NOT NULL,
  Postal_Code VARCHAR(15),
  Latitude DECIMAL(9,6),
  Longitude DECIMAL(9,6),
  Metro_Distance DECIMAL(8,2),
  CHECK (Latitude IS NULL OR Latitude BETWEEN -90 AND 90),
  CHECK (Longitude IS NULL OR Longitude BETWEEN -180 AND 180),
  CHECK (Metro_Distance IS NULL OR Metro_Distance >= 0)
);

CREATE TABLE Property (
  Property_ID INT PRIMARY KEY,
  Title VARCHAR(150) NOT NULL,
  Description TEXT,
  Property_Type VARCHAR(30) NOT NULL,
  Listing_Status VARCHAR(20) NOT NULL,
  Availability_Status VARCHAR(20) NOT NULL,
  Owner_ID INT NOT NULL,
  Location_ID INT NOT NULL,
  FOREIGN KEY (Owner_ID) REFERENCES User(User_ID),
  FOREIGN KEY (Location_ID) REFERENCES Location(Location_ID),
  CHECK (Listing_Status IN ('active','inactive')),
  CHECK (Availability_Status IN ('available','unavailable'))
);

CREATE TABLE Apartment_Detail (
  Apartment_ID INT PRIMARY KEY,
  Property_ID INT NOT NULL UNIQUE,
  Bedrooms INT NOT NULL,
  Bathrooms INT NOT NULL,
  Area DECIMAL(10,2) NOT NULL,
  Floor_No INT,
  Furnishing_Status VARCHAR(20),
  Pet_Policy VARCHAR(20),
  FOREIGN KEY (Property_ID) REFERENCES Property(Property_ID),
  CHECK (Bedrooms >= 0),
  CHECK (Bathrooms >= 0),
  CHECK (Area > 0)
);

CREATE TABLE Amenity (
  Amenity_ID INT PRIMARY KEY,
  Amenity_Name VARCHAR(100) NOT NULL UNIQUE,
  Description VARCHAR(255),
  Category VARCHAR(60)
);

CREATE TABLE Property_Amenity (
  Property_Amenity_ID INT PRIMARY KEY,
  Property_ID INT NOT NULL,
  Amenity_ID INT NOT NULL,
  Availability_Note VARCHAR(255),
  FOREIGN KEY (Property_ID) REFERENCES Property(Property_ID),
  FOREIGN KEY (Amenity_ID) REFERENCES Amenity(Amenity_ID),
  UNIQUE (Property_ID, Amenity_ID)
);

CREATE TABLE Preference (
  Preference_ID INT PRIMARY KEY,
  User_ID INT NOT NULL,
  Min_Budget DECIMAL(12,2),
  Max_Budget DECIMAL(12,2),
  Preferred_Location VARCHAR(150),
  Min_Bedrooms INT,
  Metro_Requirement BOOLEAN,
  Gym_Requirement BOOLEAN,
  Safety_Preference VARCHAR(30),
  FOREIGN KEY (User_ID) REFERENCES User(User_ID),
  CHECK (Min_Budget IS NULL OR Min_Budget >= 0),
  CHECK (Max_Budget IS NULL OR Max_Budget >= 0),
  CHECK (Min_Budget IS NULL OR Max_Budget IS NULL OR Min_Budget <= Max_Budget),
  CHECK (Min_Bedrooms IS NULL OR Min_Bedrooms >= 0)
);

CREATE TABLE Saved_Property (
  Saved_ID INT PRIMARY KEY,
  User_ID INT NOT NULL,
  Property_ID INT NOT NULL,
  Saved_Date DATE NOT NULL,
  FOREIGN KEY (User_ID) REFERENCES User(User_ID),
  FOREIGN KEY (Property_ID) REFERENCES Property(Property_ID),
  UNIQUE (User_ID, Property_ID)
);

CREATE TABLE Comparison (
  Comparison_ID INT PRIMARY KEY,
  User_ID INT NOT NULL,
  Comparison_Name VARCHAR(100) NOT NULL,
  Created_Date DATE NOT NULL,
  Status VARCHAR(20) NOT NULL,
  FOREIGN KEY (User_ID) REFERENCES User(User_ID),
  CHECK (Status IN ('active','archived'))
);

CREATE TABLE Comparison_Item (
  Comparison_Item_ID INT PRIMARY KEY,
  Comparison_ID INT NOT NULL,
  Property_ID INT NOT NULL,
  Added_Date DATE NOT NULL,
  FOREIGN KEY (Comparison_ID) REFERENCES Comparison(Comparison_ID),
  FOREIGN KEY (Property_ID) REFERENCES Property(Property_ID),
  UNIQUE (Comparison_ID, Property_ID)
);

CREATE TABLE Inquiry (
  Inquiry_ID INT PRIMARY KEY,
  User_ID INT NOT NULL,
  Property_ID INT NOT NULL,
  Owner_ID INT NOT NULL,
  Message TEXT NOT NULL,
  Inquiry_Date DATETIME NOT NULL,
  Status VARCHAR(20) NOT NULL,
  FOREIGN KEY (User_ID) REFERENCES User(User_ID),
  FOREIGN KEY (Property_ID) REFERENCES Property(Property_ID),
  FOREIGN KEY (Owner_ID) REFERENCES User(User_ID),
  CHECK (Status IN ('pending','responded','closed'))
);

CREATE TABLE Visit (
  Visit_ID INT PRIMARY KEY,
  User_ID INT NOT NULL,
  Property_ID INT NOT NULL,
  Visit_Date DATE NOT NULL,
  Visit_Time TIME NOT NULL,
  Status VARCHAR(20) NOT NULL,
  Notes VARCHAR(255),
  FOREIGN KEY (User_ID) REFERENCES User(User_ID),
  FOREIGN KEY (Property_ID) REFERENCES Property(Property_ID),
  CHECK (Status IN ('requested','confirmed','cancelled','completed'))
);

-- ===================== PHASE 3: SAMPLE DATA ==========================
INSERT INTO User (User_ID,Name,Email,Phone,Password,User_Type,Account_Status) VALUES
(1,'Aarav Sharma','aarav@example.com','9876500001','hashed_pw_1','buyer','active'),
(2,'Meera Verma','meera@example.com','9876500002','hashed_pw_2','owner','active'),
(3,'Kabir Singh','kabir@example.com','9876500003','hashed_pw_3','renter','active');

INSERT INTO Location (Location_ID,Address,Area,City,State,Postal_Code,Latitude,Longitude,Metro_Distance) VALUES
(10,'Sector campus road','Sector 12','Rajpura','Punjab','140401',30.4840,76.5940,1.20),
(11,'Model Town Main Road','Model Town','Patiala','Punjab','147001',30.3398,76.3869,0.80);

INSERT INTO Property (Property_ID,Title,Description,Property_Type,Listing_Status,Availability_Status,Owner_ID,Location_ID) VALUES
(100,'2 BHK Apartment near Market','Well ventilated apartment','Apartment','active','available',2,10),
(101,'Studio Apartment in Model Town','Compact furnished studio','Studio','active','available',2,11);

INSERT INTO Apartment_Detail (Apartment_ID,Property_ID,Bedrooms,Bathrooms,Area,Floor_No,Furnishing_Status,Pet_Policy) VALUES
(1000,100,2,2,1100,3,'semi-furnished','allowed'),
(1001,101,1,1,550,2,'fully-furnished','not-allowed');

INSERT INTO Amenity (Amenity_ID,Amenity_Name,Description,Category) VALUES
(1,'Gym','Fitness facility','Fitness'),
(2,'Parking','Dedicated parking','Convenience'),
(3,'Lift','Elevator access','Building');

INSERT INTO Property_Amenity (Property_Amenity_ID,Property_ID,Amenity_ID,Availability_Note) VALUES
(1,100,1,'Available to residents'),
(2,100,2,'One parking space'),
(3,101,3,'Lift available');

INSERT INTO Preference (Preference_ID,User_ID,Min_Budget,Max_Budget,Preferred_Location,Min_Bedrooms,Metro_Requirement,Gym_Requirement,Safety_Preference) VALUES
(500,1,10000,25000,'Rajpura',2,TRUE,TRUE,'high');

INSERT INTO Saved_Property (Saved_ID,User_ID,Property_ID,Saved_Date) VALUES
(600,1,100,'2026-11-01'),
(601,3,101,'2026-11-02');

INSERT INTO Comparison (Comparison_ID,User_ID,Comparison_Name,Created_Date,Status) VALUES
(700,1,'November shortlist','2026-11-03','active');

INSERT INTO Comparison_Item (Comparison_Item_ID,Comparison_ID,Property_ID,Added_Date) VALUES
(800,700,100,'2026-11-03'),
(801,700,101,'2026-11-03');

INSERT INTO Inquiry (Inquiry_ID,User_ID,Property_ID,Owner_ID,Message,Inquiry_Date,Status) VALUES
(900,1,100,2,'Is the apartment available for a visit?','2026-11-04 10:30:00','pending');

INSERT INTO Visit (Visit_ID,User_ID,Property_ID,Visit_Date,Visit_Time,Status,Notes) VALUES
(950,1,100,'2026-11-08','11:00:00','requested','Weekend visit preferred');

-- ===================== PHASE 3: QUERIES ==============================
-- Q1. Active and available properties with location
SELECT p.Property_ID, p.Title, p.Property_Type, l.City, l.Area, p.Availability_Status
FROM Property p JOIN Location l ON l.Location_ID = p.Location_ID
WHERE p.Listing_Status = 'active' AND p.Availability_Status = 'available';

-- Q2. Apartment details for every property
SELECT p.Property_ID, p.Title, a.Bedrooms, a.Bathrooms, a.Area, a.Furnishing_Status
FROM Property p JOIN Apartment_Detail a ON a.Property_ID = p.Property_ID;

-- Q3. Properties offering a selected amenity
SELECT p.Property_ID, p.Title, am.Amenity_Name, pa.Availability_Note
FROM Property p
JOIN Property_Amenity pa ON pa.Property_ID = p.Property_ID
JOIN Amenity am ON am.Amenity_ID = pa.Amenity_ID
WHERE am.Amenity_Name = 'Gym';

-- Q4. Properties saved by a particular user
SELECT u.Name, p.Property_ID, p.Title, sp.Saved_Date
FROM Saved_Property sp
JOIN User u ON u.User_ID = sp.User_ID
JOIN Property p ON p.Property_ID = sp.Property_ID
WHERE sp.User_ID = 1;

-- Q5. Properties in a comparison list
SELECT c.Comparison_Name, p.Property_ID, p.Title, ci.Added_Date
FROM Comparison c
JOIN Comparison_Item ci ON ci.Comparison_ID = c.Comparison_ID
JOIN Property p ON p.Property_ID = ci.Property_ID
WHERE c.Comparison_ID = 700;

-- Q6. Inquiries with property and sender
SELECT i.Inquiry_ID, u.Name AS Sender, p.Title, i.Message, i.Inquiry_Date, i.Status
FROM Inquiry i
JOIN User u ON u.User_ID = i.User_ID
JOIN Property p ON p.Property_ID = i.Property_ID;

-- Q7. Visit schedule
SELECT v.Visit_ID, u.Name, p.Title, v.Visit_Date, v.Visit_Time, v.Status
FROM Visit v
JOIN User u ON u.User_ID = v.User_ID
JOIN Property p ON p.Property_ID = v.Property_ID
ORDER BY v.Visit_Date, v.Visit_Time;

-- Q8. Number of properties per owner
SELECT u.User_ID, u.Name, COUNT(p.Property_ID) AS Property_Count
FROM User u LEFT JOIN Property p ON p.Owner_ID = u.User_ID
GROUP BY u.User_ID, u.Name;

-- ===================== PHASE 3: VERIFICATION =========================
-- Duplicate saved pairs (should return no rows)
SELECT User_ID, Property_ID, COUNT(*) FROM Saved_Property
GROUP BY User_ID, Property_ID HAVING COUNT(*) > 1;

-- Properties without apartment details (should return no rows)
SELECT p.Property_ID FROM Property p
LEFT JOIN Apartment_Detail a ON a.Property_ID = p.Property_ID
WHERE a.Apartment_ID IS NULL;

-- Properties with a missing owner or location (should return no rows)
SELECT p.Property_ID FROM Property p
LEFT JOIN User u ON u.User_ID = p.Owner_ID
LEFT JOIN Location l ON l.Location_ID = p.Location_ID
WHERE u.User_ID IS NULL OR l.Location_ID IS NULL;

-- Reconstructed saved-property view
SELECT sp.Saved_ID, u.Name, p.Title, l.City, sp.Saved_Date
FROM Saved_Property sp
JOIN User u ON u.User_ID = sp.User_ID
JOIN Property p ON p.Property_ID = sp.Property_ID
JOIN Location l ON l.Location_ID = p.Location_ID;

-- ===================== PHASE 3: SCREENSHOT QUERIES ===================
SHOW TABLES;
SELECT User_ID, Name, Email, User_Type, Account_Status FROM User;
SELECT p.Property_ID, p.Title, l.City, l.Area, p.Availability_Status
FROM Property p JOIN Location l ON l.Location_ID = p.Location_ID;
SELECT p.Property_ID, p.Title, a.Amenity_Name
FROM Property p
JOIN Property_Amenity pa ON pa.Property_ID = p.Property_ID
JOIN Amenity a ON a.Amenity_ID = pa.Amenity_ID
ORDER BY p.Property_ID;
SELECT u.Name, p.Title, sp.Saved_Date
FROM Saved_Property sp
JOIN User u ON u.User_ID = sp.User_ID
JOIN Property p ON p.Property_ID = sp.Property_ID;
SELECT Comparison_ID, COUNT(*) AS Property_Count FROM Comparison_Item GROUP BY Comparison_ID;
SELECT COUNT(*) AS Total_Properties FROM Property;


-- ===================== PHASE 4: SUPPORTING TABLES =====================
-- ============================================================================
-- NESTWISE DBMS PROJECT - PHASE 4 SUPPORTING TABLES
-- Run this AFTER ensuring your Phase 3 NestWise database & tables exist.
-- ============================================================================
USE NestWise;

-- Supporting Table 1: Stores owner summary reports generated by Cursor Program 1
CREATE TABLE IF NOT EXISTS Owner_Summary_Report (
    Owner_ID INT PRIMARY KEY,
    Owner_Name VARCHAR(100) NOT NULL,
    Total_Properties INT NOT NULL DEFAULT 0,
    Available_Properties INT NOT NULL DEFAULT 0,
    Pending_Inquiries INT NOT NULL DEFAULT 0,
    Generated_At DATETIME NOT NULL,
    FOREIGN KEY (Owner_ID) REFERENCES User(User_ID)
);

-- Supporting Table 2: Logs overdue visits processed by Cursor Program 2
CREATE TABLE IF NOT EXISTS Visit_Processing_Log (
    Log_ID INT AUTO_INCREMENT PRIMARY KEY,
    Visit_ID INT NOT NULL,
    User_ID INT NOT NULL,
    Property_ID INT NOT NULL,
    Original_Visit_Date DATE NOT NULL,
    Action_Taken VARCHAR(100) NOT NULL,
    Processed_At DATETIME NOT NULL
);

-- Supporting Table 3: Stores automatic status audit records from Trigger 2
CREATE TABLE IF NOT EXISTS Property_Audit_Log (
    Audit_ID INT AUTO_INCREMENT PRIMARY KEY,
    Property_ID INT NOT NULL,
    Old_Listing_Status VARCHAR(20),
    New_Listing_Status VARCHAR(20),
    Old_Availability_Status VARCHAR(20),
    New_Availability_Status VARCHAR(20),
    Changed_At DATETIME NOT NULL,
    FOREIGN KEY (Property_ID) REFERENCES Property(Property_ID)
);

-- ===================== PHASE 4: CURSOR 1: Generate_Owner_Property_Report =====================
DROP PROCEDURE IF EXISTS Generate_Owner_Property_Report;
DELIMITER //

CREATE PROCEDURE Generate_Owner_Property_Report()
BEGIN
    DECLARE v_owner_id INT;
    DECLARE v_owner_name VARCHAR(100);
    DECLARE v_total_props INT DEFAULT 0;
    DECLARE v_avail_props INT DEFAULT 0;
    DECLARE v_pending_inq INT DEFAULT 0;
    DECLARE v_done INT DEFAULT 0;
    DECLARE v_cursor_open TINYINT DEFAULT 0;
    DECLARE v_err_msg VARCHAR(255);

    DECLARE owner_cur CURSOR FOR
        SELECT User_ID, Name
        FROM User
        WHERE User_Type = 'owner' AND Account_Status = 'active';

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_err_msg = MESSAGE_TEXT;
        IF v_cursor_open = 1 THEN
            CLOSE owner_cur;
        END IF;
        ROLLBACK;
        SELECT CONCAT('Error generating owner report: ', COALESCE(v_err_msg, 'Unknown error')) AS Error_Message;
    END;

    START TRANSACTION;

    DELETE FROM Owner_Summary_Report WHERE Owner_ID > 0;

    OPEN owner_cur;
    SET v_cursor_open = 1;

    read_loop: LOOP
        FETCH owner_cur INTO v_owner_id, v_owner_name;
        IF v_done = 1 THEN
            LEAVE read_loop;
        END IF;

        SELECT COUNT(*),
               COALESCE(SUM(CASE WHEN Availability_Status = 'available' THEN 1 ELSE 0 END), 0)
        INTO v_total_props, v_avail_props
        FROM Property
        WHERE Owner_ID = v_owner_id;

        SELECT COUNT(*)
        INTO v_pending_inq
        FROM Inquiry
        WHERE Owner_ID = v_owner_id AND Status = 'pending';

        INSERT INTO Owner_Summary_Report
            (Owner_ID, Owner_Name, Total_Properties, Available_Properties, Pending_Inquiries, Generated_At)
        VALUES
            (v_owner_id, v_owner_name, v_total_props, v_avail_props, v_pending_inq, NOW());
    END LOOP;

    CLOSE owner_cur;
    SET v_cursor_open = 0;

    COMMIT;

    SELECT * FROM Owner_Summary_Report;
END //

DELIMITER ;

-- Execute Cursor Program 1
CALL Generate_Owner_Property_Report();

-- ===================== PHASE 4: CURSOR 2: Flag_Overdue_Pending_Visits =====================
DROP PROCEDURE IF EXISTS Flag_Overdue_Pending_Visits;
DELIMITER //

CREATE PROCEDURE Flag_Overdue_Pending_Visits(IN p_cutoff_date DATE)
BEGIN
    DECLARE v_visit_id INT;
    DECLARE v_user_id INT;
    DECLARE v_property_id INT;
    DECLARE v_visit_date DATE;
    DECLARE v_done INT DEFAULT 0;
    DECLARE v_cursor_open TINYINT DEFAULT 0;
    DECLARE v_processed_count INT DEFAULT 0;
    DECLARE v_err_msg VARCHAR(255);

    DECLARE visit_cur CURSOR FOR
        SELECT Visit_ID, User_ID, Property_ID, Visit_Date
        FROM Visit
        WHERE Status = 'requested' AND Visit_Date < p_cutoff_date;

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_err_msg = MESSAGE_TEXT;
        IF v_cursor_open = 1 THEN
            CLOSE visit_cur;
        END IF;
        ROLLBACK;
        SELECT CONCAT('Visit Cleanup Failed: ', COALESCE(v_err_msg, 'Unexpected SQL error')) AS Error_Message;
    END;

    IF p_cutoff_date IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Cutoff date cannot be NULL.';
    END IF;

    START TRANSACTION;

    OPEN visit_cur;
    SET v_cursor_open = 1;

    visit_loop: LOOP
        FETCH visit_cur INTO v_visit_id, v_user_id, v_property_id, v_visit_date;
        IF v_done = 1 THEN
            LEAVE visit_loop;
        END IF;

        UPDATE Visit
        SET Status = 'cancelled',
            Notes = CONCAT(COALESCE(Notes, ''), ' | Auto-cancelled: overdue request')
        WHERE Visit_ID = v_visit_id;

        INSERT INTO Visit_Processing_Log
            (Visit_ID, User_ID, Property_ID, Original_Visit_Date, Action_Taken, Processed_At)
        VALUES
            (v_visit_id, v_user_id, v_property_id, v_visit_date, 'Auto-cancelled overdue visit', NOW());

        SET v_processed_count = v_processed_count + 1;
    END LOOP;

    CLOSE visit_cur;
    SET v_cursor_open = 0;

    COMMIT;

    SELECT v_processed_count AS Overdue_Visits_Cancelled;
    SELECT * FROM Visit_Processing_Log;
END //

DELIMITER ;

-- Test 1: Process overdue 'requested' visits before 2026-12-01
CALL Flag_Overdue_Pending_Visits('2026-12-01');

-- Verify updated Visit record
SELECT Visit_ID, Property_ID, Visit_Date, Status, Notes FROM Visit;

-- Test 2: Demonstrate exception handling with NULL cutoff date
CALL Flag_Overdue_Pending_Visits(NULL);

-- ===================== PHASE 4: PROCEDURE 1: Schedule_Property_Visit =====================
DROP PROCEDURE IF EXISTS Schedule_Property_Visit;
DELIMITER //

CREATE PROCEDURE Schedule_Property_Visit(
    IN  p_visit_id    INT,
    IN  p_user_id     INT,
    IN  p_property_id INT,
    IN  p_visit_date  DATE,
    IN  p_visit_time  TIME,
    IN  p_notes       VARCHAR(255),
    OUT p_status_msg  VARCHAR(200)
)
BEGIN
    DECLARE v_user_status VARCHAR(20);
    DECLARE v_listing_status VARCHAR(20);
    DECLARE v_avail_status VARCHAR(20);
    DECLARE v_conflict_count INT DEFAULT 0;
    DECLARE v_err_msg VARCHAR(255);

    DECLARE EXIT HANDLER FOR 1062
    BEGIN
        ROLLBACK;
        SET p_status_msg = 'Error (1062): Duplicate Visit_ID. Please provide a unique Visit_ID.';
    END;

    DECLARE EXIT HANDLER FOR 1452
    BEGIN
        ROLLBACK;
        SET p_status_msg = 'Error (1452): Invalid User_ID or Property_ID reference.';
    END;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_err_msg = MESSAGE_TEXT;
        ROLLBACK;
        SET p_status_msg = CONCAT('Transaction Failed: ', COALESCE(v_err_msg, 'Unexpected SQL error'));
    END;

    START TRANSACTION;

    SELECT Account_Status INTO v_user_status
    FROM User
    WHERE User_ID = p_user_id;

    IF v_user_status IS NULL OR v_user_status <> 'active' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'User account does not exist or is inactive.';
    END IF;

    SELECT Listing_Status, Availability_Status
    INTO v_listing_status, v_avail_status
    FROM Property
    WHERE Property_ID = p_property_id;

    IF v_listing_status IS NULL OR v_listing_status <> 'active' OR v_avail_status <> 'available' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Property does not exist or is currently unavailable.';
    END IF;

    SELECT COUNT(*) INTO v_conflict_count
    FROM Visit
    WHERE Property_ID = p_property_id
      AND Visit_Date = p_visit_date
      AND Visit_Time = p_visit_time
      AND Status IN ('requested', 'confirmed');

    IF v_conflict_count > 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Time slot already booked for this property.';
    END IF;

    INSERT INTO Visit (Visit_ID, User_ID, Property_ID, Visit_Date, Visit_Time, Status, Notes)
    VALUES (p_visit_id, p_user_id, p_property_id, p_visit_date, p_visit_time, 'requested', p_notes);

    UPDATE Inquiry
    SET Status = 'responded'
    WHERE User_ID = p_user_id
      AND Property_ID = p_property_id
      AND Status = 'pending'
      AND Inquiry_ID > 0;

    COMMIT;

    SET p_status_msg = CONCAT('Success: Visit ', p_visit_id, ' scheduled for Property ', p_property_id, '.');
END //

DELIMITER ;

-- Test 1: Valid visit booking
CALL Schedule_Property_Visit(951, 3, 100, '2026-12-20', '15:00:00', 'Afternoon apartment tour', @msg);
SELECT @msg AS Booking_Status;

-- Test 2: Duplicate Visit_ID (Triggers Error 1062 handler)
CALL Schedule_Property_Visit(951, 3, 100, '2026-12-21', '16:00:00', 'Duplicate ID test', @msg);
SELECT @msg AS Duplicate_Test;

-- Test 3: Non-existent Property_ID (Triggers SIGNAL + SQLEXCEPTION handler)
CALL Schedule_Property_Visit(952, 3, 999, '2026-12-22', '16:00:00', 'Invalid property test', @msg);
SELECT @msg AS Invalid_Property_Test;

-- ===================== PHASE 4: PROCEDURE 2: Transfer_Property_Availability =====================
DROP PROCEDURE IF EXISTS Transfer_Property_Availability;
DELIMITER //

CREATE PROCEDURE Transfer_Property_Availability(
    IN    p_property_id      INT,
    IN    p_new_availability VARCHAR(20),
    INOUT p_total_cancelled  INT,
    OUT   p_result_msg       VARCHAR(200)
)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    DECLARE v_cancelled_now INT DEFAULT 0;
    DECLARE v_closed_inq INT DEFAULT 0;
    DECLARE v_err_msg VARCHAR(255);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_err_msg = MESSAGE_TEXT;
        ROLLBACK;
        SET p_result_msg = CONCAT('Operation Failed: ', COALESCE(v_err_msg, 'Unexpected SQL error'));
    END;

    IF p_new_availability NOT IN ('available', 'unavailable') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid status. Allowed values: available or unavailable.';
    END IF;

    SELECT COUNT(*) INTO v_exists
    FROM Property
    WHERE Property_ID = p_property_id;

    IF v_exists = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Property_ID does not exist in NestWise.';
    END IF;

    START TRANSACTION;

    UPDATE Property
    SET Availability_Status = p_new_availability
    WHERE Property_ID = p_property_id;

    IF p_new_availability = 'unavailable' THEN
        UPDATE Visit
        SET Status = 'cancelled',
            Notes = CONCAT(COALESCE(Notes, ''), ' | Property became unavailable')
        WHERE Property_ID = p_property_id
          AND Status = 'requested'
          AND Visit_ID > 0;
        SET v_cancelled_now = ROW_COUNT();

        UPDATE Inquiry
        SET Status = 'closed'
        WHERE Property_ID = p_property_id
          AND Status = 'pending'
          AND Inquiry_ID > 0;
        SET v_closed_inq = ROW_COUNT();

        SET p_total_cancelled = COALESCE(p_total_cancelled, 0) + v_cancelled_now;
        SET p_result_msg = CONCAT(
            'Property ', p_property_id, ' marked unavailable. Cancelled ',
            v_cancelled_now, ' visit(s) and closed ', v_closed_inq, ' inquiry(s).'
        );
    ELSE
        SET p_result_msg = CONCAT('Property ', p_property_id, ' marked available for new visits.');
    END IF;

    COMMIT;
END //

DELIMITER ;

-- Test 1: Mark Property 100 unavailable (cancels Visit 951 and closes Inquiry 900)
SET @cum_cancelled = 0;
CALL Transfer_Property_Availability(100, 'unavailable', @cum_cancelled, @res);
SELECT @cum_cancelled AS Cumulative_Cancelled_Visits, @res AS Result_Message;

-- Test 2: Re-open Property 100 as available
CALL Transfer_Property_Availability(100, 'available', @cum_cancelled, @res);
SELECT @cum_cancelled AS Cumulative_Cancelled_Visits, @res AS Result_Message;

-- Test 3: Exception test with invalid status value
CALL Transfer_Property_Availability(100, 'sold', @cum_cancelled, @res);
SELECT @res AS Invalid_Status_Test;

-- ===================== PHASE 4: FUNCTION 1: Calculate_Property_Match_Score =====================
DROP FUNCTION IF EXISTS Calculate_Property_Match_Score;
DELIMITER //

CREATE FUNCTION Calculate_Property_Match_Score(
    p_user_id INT,
    p_property_id INT
)
RETURNS INT
READS SQL DATA
BEGIN
    DECLARE v_pref_loc VARCHAR(150);
    DECLARE v_min_bed INT;
    DECLARE v_metro_req BOOLEAN;
    DECLARE v_gym_req BOOLEAN;

    DECLARE v_city VARCHAR(100);
    DECLARE v_metro_dist DECIMAL(8,2);
    DECLARE v_bedrooms INT;
    DECLARE v_has_gym INT DEFAULT 0;

    DECLARE v_score INT DEFAULT 0;
    DECLARE v_not_found TINYINT DEFAULT 0;

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_not_found = 1;

    IF p_user_id IS NULL OR p_property_id IS NULL THEN
        RETURN -1;
    END IF;

    SET v_not_found = 0;
    SELECT Preferred_Location, Min_Bedrooms, Metro_Requirement, Gym_Requirement
    INTO v_pref_loc, v_min_bed, v_metro_req, v_gym_req
    FROM Preference
    WHERE User_ID = p_user_id
    ORDER BY Preference_ID DESC
    LIMIT 1;

    IF v_not_found = 1 THEN
        RETURN -1;
    END IF;

    SET v_not_found = 0;
    SELECT l.City, l.Metro_Distance, a.Bedrooms
    INTO v_city, v_metro_dist, v_bedrooms
    FROM Property p
    JOIN Location l ON l.Location_ID = p.Location_ID
    JOIN Apartment_Detail a ON a.Property_ID = p.Property_ID
    WHERE p.Property_ID = p_property_id;

    IF v_not_found = 1 THEN
        RETURN -1;
    END IF;

    -- Criterion 1: City match (30 points)
    IF v_pref_loc IS NOT NULL AND LOWER(v_city) = LOWER(v_pref_loc) THEN
        SET v_score = v_score + 30;
    END IF;

    -- Criterion 2: Minimum bedrooms met (25 points)
    IF v_min_bed IS NULL OR v_bedrooms >= v_min_bed THEN
        SET v_score = v_score + 25;
    END IF;

    -- Criterion 3: Metro proximity requirement within 2 km (25 points)
    IF COALESCE(v_metro_req, FALSE) = FALSE
       OR (v_metro_dist IS NOT NULL AND v_metro_dist <= 2.00) THEN
        SET v_score = v_score + 25;
    END IF;

    -- Criterion 4: Gym requirement check (20 points)
    SELECT COUNT(*) INTO v_has_gym
    FROM Property_Amenity pa
    JOIN Amenity am ON am.Amenity_ID = pa.Amenity_ID
    WHERE pa.Property_ID = p_property_id
      AND LOWER(am.Amenity_Name) = 'gym';

    IF COALESCE(v_gym_req, FALSE) = FALSE OR v_has_gym > 0 THEN
        SET v_score = v_score + 20;
    END IF;

    RETURN v_score;
END //

DELIMITER ;

-- Test 1: Rank all properties for User 1 (Aarav Sharma) by match score
SELECT p.Property_ID,
       p.Title,
       l.City,
       Calculate_Property_Match_Score(1, p.Property_ID) AS Match_Score
FROM Property p
JOIN Location l ON l.Location_ID = p.Location_ID
ORDER BY Match_Score DESC;

-- Test 2: Demonstrate exception handling for a user with no preferences (User 999)
SELECT Calculate_Property_Match_Score(999, 100) AS Missing_User_Score;

-- ===================== PHASE 4: FUNCTION 2: Get_Property_Engagement_Level =====================
DROP FUNCTION IF EXISTS Get_Property_Engagement_Level;
DELIMITER //

CREATE FUNCTION Get_Property_Engagement_Level(p_property_id INT)
RETURNS VARCHAR(30)
READS SQL DATA
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    DECLARE v_saves INT DEFAULT 0;
    DECLARE v_comps INT DEFAULT 0;
    DECLARE v_inquiries INT DEFAULT 0;
    DECLARE v_visits INT DEFAULT 0;
    DECLARE v_weighted_index INT DEFAULT 0;

    DECLARE CONTINUE HANDLER FOR SQLEXCEPTION
        RETURN 'Calculation Error';

    IF p_property_id IS NULL OR p_property_id <= 0 THEN
        RETURN 'Invalid Property ID';
    END IF;

    SELECT COUNT(*) INTO v_exists
    FROM Property
    WHERE Property_ID = p_property_id;

    IF v_exists = 0 THEN
        RETURN 'Property Not Found';
    END IF;

    SELECT COUNT(*) INTO v_saves FROM Saved_Property WHERE Property_ID = p_property_id;
    SELECT COUNT(*) INTO v_comps FROM Comparison_Item WHERE Property_ID = p_property_id;
    SELECT COUNT(*) INTO v_inquiries FROM Inquiry WHERE Property_ID = p_property_id;
    SELECT COUNT(*) INTO v_visits FROM Visit WHERE Property_ID = p_property_id;

    -- Weighted engagement index: Save(1) + Comparison(1) + Inquiry(2) + Visit(3)
    SET v_weighted_index = (v_saves * 1) + (v_comps * 1) + (v_inquiries * 2) + (v_visits * 3);

    IF v_weighted_index >= 6 THEN
        RETURN 'High Demand';
    ELSEIF v_weighted_index >= 3 THEN
        RETURN 'Moderate Demand';
    ELSE
        RETURN 'Low Demand';
    END IF;
END //

DELIMITER ;

-- Test 1: Evaluate engagement tier for every property in NestWise
SELECT p.Property_ID,
       p.Title,
       Get_Property_Engagement_Level(p.Property_ID) AS Demand_Tier
FROM Property p;

-- Test 2: Demonstrate exception handling for non-existent and invalid Property IDs
SELECT Get_Property_Engagement_Level(999) AS NonExistent_Property,
       Get_Property_Engagement_Level(-5)  AS Invalid_Property;

-- ===================== PHASE 4: TRIGGER 1: trg_Before_Inquiry_Validate =====================
DROP TRIGGER IF EXISTS trg_Before_Inquiry_Validate;
DELIMITER //

CREATE TRIGGER trg_Before_Inquiry_Validate
BEFORE INSERT ON Inquiry
FOR EACH ROW
BEGIN
    DECLARE v_actual_owner INT;
    DECLARE v_listing_status VARCHAR(20);
    DECLARE v_avail_status VARCHAR(20);

    -- Rule 1: Ensure message is not blank
    IF NEW.Message IS NULL OR TRIM(NEW.Message) = '' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Inquiry Validation Error: Message cannot be empty.';
    END IF;

    -- Fetch actual owner and status from Property
    SELECT Owner_ID, Listing_Status, Availability_Status
    INTO v_actual_owner, v_listing_status, v_avail_status
    FROM Property
    WHERE Property_ID = NEW.Property_ID;

    -- Rule 2: Property must be active and available
    IF v_listing_status IS NULL OR v_listing_status <> 'active' OR v_avail_status <> 'available' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Inquiry Validation Error: Cannot inquire on an inactive or unavailable property.';
    END IF;

    -- Rule 3: Inquiry Owner_ID must match the actual Property Owner_ID
    IF NEW.Owner_ID <> v_actual_owner THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Inquiry Validation Error: Owner_ID does not match the actual owner of this property.';
    END IF;

    -- Rule 4: Prevent self-inquiries by property owners
    IF NEW.User_ID = NEW.Owner_ID THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Inquiry Validation Error: Owners cannot submit an inquiry on their own property.';
    END IF;

    -- Clean message whitespace and auto-fill timestamp if NULL
    SET NEW.Message = TRIM(NEW.Message);
    IF NEW.Inquiry_Date IS NULL THEN
        SET NEW.Inquiry_Date = NOW();
    END IF;
END //

DELIMITER ;

-- Test 1: Valid inquiry insert (succeeds and trims whitespace)
INSERT INTO Inquiry (Inquiry_ID, User_ID, Property_ID, Owner_ID, Message, Inquiry_Date, Status)
VALUES (901, 3, 100, 2, '  Is parking included in the rent?  ', NOW(), 'pending');

SELECT Inquiry_ID, User_ID, Property_ID, Owner_ID, Message, Status
FROM Inquiry WHERE Inquiry_ID = 901;

-- Expected error: select these lines, remove the '-- ' (Ctrl+/) and run separately
-- Test 2: Invalid Owner_ID (User 1 is not the owner of Property 100 -> blocked by trigger)
-- INSERT INTO Inquiry (Inquiry_ID, User_ID, Property_ID, Owner_ID, Message, Inquiry_Date, Status)
-- VALUES (902, 3, 100, 1, 'Wrong owner test', NOW(), 'pending');

-- Test 3: Self-inquiry by owner (User 2 inquiring on own Property 100 -> blocked by trigger)
-- INSERT INTO Inquiry (Inquiry_ID, User_ID, Property_ID, Owner_ID, Message, Inquiry_Date, Status)
-- VALUES (903, 2, 100, 2, 'Self inquiry test', NOW(), 'pending');

-- ===================== PHASE 4: TRIGGER 2: trg_After_Property_Status_Audit =====================
DROP TRIGGER IF EXISTS trg_After_Property_Status_Audit;
DELIMITER //

CREATE TRIGGER trg_After_Property_Status_Audit
AFTER UPDATE ON Property
FOR EACH ROW
BEGIN
    -- Business Rule Validation: An inactive listing cannot remain available
    IF NEW.Listing_Status = 'inactive' AND NEW.Availability_Status = 'available' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Status Conflict Error: An inactive property listing cannot be marked available.';
    END IF;

    -- Log audit entry automatically whenever either status column changes
    IF OLD.Listing_Status <> NEW.Listing_Status
       OR OLD.Availability_Status <> NEW.Availability_Status THEN
        INSERT INTO Property_Audit_Log (
            Property_ID,
            Old_Listing_Status,
            New_Listing_Status,
            Old_Availability_Status,
            New_Availability_Status,
            Changed_At
        )
        VALUES (
            NEW.Property_ID,
            OLD.Listing_Status,
            NEW.Listing_Status,
            OLD.Availability_Status,
            NEW.Availability_Status,
            NOW()
        );
    END IF;
END //

DELIMITER ;

-- Test 1: Valid status update on Property 101 (automatically creates audit log entry)
UPDATE Property
SET Availability_Status = 'unavailable'
WHERE Property_ID = 101;

-- View automatic audit record captured by the trigger
SELECT * FROM Property_Audit_Log;

-- Expected error: select these lines, remove the '-- ' (Ctrl+/) and run separately
-- Test 2: Invalid status update (inactive + available -> blocked & rolled back by trigger)
-- UPDATE Property
-- SET Listing_Status = 'inactive', Availability_Status = 'available'
-- WHERE Property_ID = 100;

-- ===================== PHASE 3: CONSTRAINT TESTS =====================
-- Every statement below MUST fail. Uncomment and run ONE at a time.
-- 1. Duplicate primary key
-- INSERT INTO User VALUES (1,'Test','test@example.com',NULL,'pw','buyer','active');
-- 2. Duplicate email
-- INSERT INTO User VALUES (20,'Test','aarav@example.com',NULL,'pw','buyer','active');
-- 3. Owner does not exist
-- INSERT INTO Property VALUES (200,'Test',NULL,'Apartment','active','available',999,10);
-- 4. Location does not exist
-- INSERT INTO Property VALUES (200,'Test',NULL,'Apartment','active','available',2,999);
-- 5. Second detail row for Property 100
-- INSERT INTO Apartment_Detail VALUES (2000,100,1,1,500,1,NULL,NULL);
-- 6. Duplicate saved property
-- INSERT INTO Saved_Property VALUES (650,1,100,'2026-11-05');
-- 7. Duplicate comparison item
-- INSERT INTO Comparison_Item VALUES (850,700,100,'2026-11-05');
-- 8. Min budget above max budget
-- INSERT INTO Preference VALUES (550,1,30000,10000,'Rajpura',1,FALSE,FALSE,'low');
-- 9. Area must be positive
-- UPDATE Apartment_Detail SET Area = 0 WHERE Property_ID = 100;
-- 10. Invalid inquiry status
-- INSERT INTO Inquiry VALUES (990,3,100,2,'Status test',NOW(),'waiting');
