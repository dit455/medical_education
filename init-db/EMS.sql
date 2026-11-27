-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: ems_dev
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `tbl_attendance`
--

DROP TABLE IF EXISTS `tbl_attendance`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_attendance` (
  `attendance_id` int NOT NULL AUTO_INCREMENT,
  `student_id` int NOT NULL,
  `subject_id` int DEFAULT NULL,
  `exam_type` varchar(50) DEFAULT NULL,
  `attendance` int DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `updated_by` varchar(50) DEFAULT NULL,
  `updated_date` datetime DEFAULT NULL,
  `status_` varchar(20) NOT NULL DEFAULT 'Active',
  PRIMARY KEY (`attendance_id`),
  KEY `student_id` (`student_id`),
  CONSTRAINT `tbl_attendance_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `tbl_student_master` (`student_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_attendance`
--

LOCK TABLES `tbl_attendance` WRITE;
/*!40000 ALTER TABLE `tbl_attendance` DISABLE KEYS */;
/*!40000 ALTER TABLE `tbl_attendance` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_category_master`
--

DROP TABLE IF EXISTS `tbl_category_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_category_master` (
  `cat_id` int NOT NULL,
  `cat_desc` varchar(100) DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `updated_by` varchar(50) DEFAULT NULL,
  `updated_date` datetime DEFAULT NULL,
  `status_` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`cat_id`),
  CONSTRAINT `tbl_category_master_chk_1` CHECK ((`cat_id` between 0 and 99999))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_category_master`
--

LOCK TABLES `tbl_category_master` WRITE;
/*!40000 ALTER TABLE `tbl_category_master` DISABLE KEYS */;
INSERT INTO `tbl_category_master` VALUES (1,'Medical','system','2026-06-18 00:36:01',NULL,NULL,1),(2,'Allied Health','system','2026-06-18 00:36:01',NULL,NULL,1),(3,'Nursing','system','2026-06-18 00:36:01',NULL,NULL,1),(4,'Dental','system','2026-06-18 00:36:01',NULL,NULL,1),(5,'Opthomology','system','2026-06-18 00:36:01',NULL,NULL,1),(6,'Ayurveda','system','2026-06-18 00:36:01',NULL,NULL,1),(7,'Pharmacy','system','2026-06-18 00:36:01',NULL,NULL,1);
/*!40000 ALTER TABLE `tbl_category_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_course_master`
--

DROP TABLE IF EXISTS `tbl_course_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_course_master` (
  `course_id` int NOT NULL,
  `course_desc` varchar(200) DEFAULT NULL,
  `course_abbr` varchar(30) DEFAULT NULL,
  `bome_status` int DEFAULT NULL,
  `boen_status` int DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `updated_by` varchar(50) DEFAULT NULL,
  `updated_date` datetime DEFAULT NULL,
  `status_` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`course_id`),
  CONSTRAINT `tbl_course_master_chk_1` CHECK ((`course_id` between 0 and 99999)),
  CONSTRAINT `tbl_course_master_chk_2` CHECK ((`bome_status` between 0 and 9)),
  CONSTRAINT `tbl_course_master_chk_3` CHECK ((`boen_status` between 0 and 9))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_course_master`
--

LOCK TABLES `tbl_course_master` WRITE;
/*!40000 ALTER TABLE `tbl_course_master` DISABLE KEYS */;
INSERT INTO `tbl_course_master` VALUES (1,'Diploma In General Nursing And Midwifery','DGNM',1,1,'system','2026-06-18 00:36:10','admin','2026-06-25 01:39:03',1),(2,'Certificate Course In Auxiliary-Nursing-Midwifery','ANM',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(3,'Diploma In Medical Lab. Technology','DMLT',1,1,'system','2026-06-18 00:36:10','admin','2026-06-25 01:02:07',1),(4,'Diploma In Certified Radiological Assistance (Revised)','DCRA',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(5,'Diploma In Clinical Echo Cardiography','DCEC',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(6,'Diploma In Dialysis Technology (Old)','DDT-OLD',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(7,'Diploma In Homoeopathy Pharmacy','DHP',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(8,'Diploma In Siddha Pharmacy','DSP',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(9,'Diploma In Ophthalmic Techniques','DOT',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(10,'Diploma In Optometry Certificate','DO',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(11,'Diploma In Health Inspector','DHI',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(12,'Diploma For Ayurveda Panchakarma Therapist','DAPT',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(13,'Diploma In Ayurveda Pharmacy','DAP',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(14,'Diploma In Pharmacy (Old)','DPHARM-OLD',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(15,'Diploma In Clinical Echo Cardiography (Revised)','DCEC-REV',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(16,'Diploma In Dialysis Technology','DDT',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(17,'Diploma In Multipurpose Health Worker (Female)','DMHW-F',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(18,'Diploma In Dental Hygienist','DDH',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(19,'Diploma In Dental Mechanic','DDM',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(20,'Diploma In Medical Imaging Technology','DMIT',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(21,'Diploma In Cardiac Care Technology','DCCT',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(22,'Diploma In Operation Theatre Technology','DOTT',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(23,'Diploma In Pharmacy','D.PHARM',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(24,'Diploma In Anaesthesia Technology','DAT',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(25,'Diploma In Emergency Care Technology','DECT',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1),(26,'Diploma In Sanitary Inspector','DSI',1,1,'system','2026-06-18 00:36:10',NULL,NULL,1);
/*!40000 ALTER TABLE `tbl_course_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_course_subject_map`
--

DROP TABLE IF EXISTS `tbl_course_subject_map`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_course_subject_map` (
  `course_subject_id` int NOT NULL,
  `course_id` int NOT NULL,
  `subject_id` int NOT NULL,
  `year_id` int NOT NULL,
  `sem_id` int NOT NULL,
  `priority_id` int NOT NULL,
  `created_by` varchar(50) DEFAULT 'admin',
  `created_date` datetime DEFAULT NULL,
  `updated_by` varchar(50) DEFAULT NULL,
  `updated_date` datetime DEFAULT NULL,
  `status_` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`course_subject_id`),
  UNIQUE KEY `uq_course_subject_map` (`course_id`,`subject_id`,`year_id`,`sem_id`),
  KEY `fk_course_subject_map_subject` (`subject_id`),
  KEY `fk_course_subject_map_year` (`year_id`),
  KEY `fk_course_subject_map_sem` (`sem_id`),
  CONSTRAINT `fk_course_subject_map_course` FOREIGN KEY (`course_id`) REFERENCES `tbl_course_master` (`course_id`),
  CONSTRAINT `fk_course_subject_map_sem` FOREIGN KEY (`sem_id`) REFERENCES `tbl_exam_sem_master` (`sem_id`),
  CONSTRAINT `fk_course_subject_map_subject` FOREIGN KEY (`subject_id`) REFERENCES `tbl_subject_master` (`subject_id`),
  CONSTRAINT `fk_course_subject_map_year` FOREIGN KEY (`year_id`) REFERENCES `tbl_year_master` (`year_id`),
  CONSTRAINT `tbl_course_subject_map_chk_1` CHECK ((`course_subject_id` between 0 and 9999999999))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_course_subject_map`
--

LOCK TABLES `tbl_course_subject_map` WRITE;
/*!40000 ALTER TABLE `tbl_course_subject_map` DISABLE KEYS */;
INSERT INTO `tbl_course_subject_map` VALUES (1,20,28,1,1,1,'system','2026-10-08 13:42:36',NULL,NULL,1),(2,20,29,1,1,2,'system','2026-10-08 13:42:36',NULL,NULL,1),(3,20,30,1,1,3,'system','2026-10-08 13:42:36',NULL,NULL,1),(4,20,56,1,1,4,'system','2026-10-08 13:42:36',NULL,NULL,1),(5,20,55,2,3,1,'system','2026-10-08 13:42:36',NULL,NULL,1),(6,20,57,2,3,2,'system','2026-10-08 13:42:36',NULL,NULL,1),(7,20,59,2,3,3,'system','2026-10-08 13:42:36',NULL,NULL,1),(8,20,58,2,3,4,'system','2026-10-08 13:42:36',NULL,NULL,1),(9,21,28,1,1,1,'system','2026-10-08 13:42:36',NULL,NULL,1),(10,21,29,1,1,2,'system','2026-10-08 13:42:36',NULL,NULL,1),(11,21,30,1,1,3,'system','2026-10-08 13:42:36',NULL,NULL,1),(12,21,61,2,3,1,'system','2026-10-08 13:42:36',NULL,NULL,1),(13,21,62,2,3,2,'system','2026-10-08 13:42:36',NULL,NULL,1),(14,11,9,1,1,1,'admin','2026-08-07 13:23:57','admin','2026-08-07 13:24:07',1),(15,11,1,1,1,1,'admin','2026-08-07 14:27:52',NULL,NULL,1),(17,16,31,2,3,1,'system','2026-10-08 13:42:36',NULL,NULL,1),(18,11,3,1,1,1,'admin','2026-08-07 16:19:07',NULL,NULL,1),(19,22,28,1,1,1,'system','2026-10-08 13:42:36',NULL,NULL,1),(20,22,29,1,1,2,'system','2026-10-08 13:42:36',NULL,NULL,1),(21,22,30,1,1,3,'system','2026-10-08 13:42:36',NULL,NULL,1),(22,22,64,1,1,4,'system','2026-10-08 13:42:36',NULL,NULL,1),(23,8,10,1,1,1,'admin','2026-08-07 16:35:37',NULL,NULL,1),(24,22,66,2,3,2,'system','2026-10-08 13:42:36',NULL,NULL,1),(25,8,15,1,1,1,'admin','2026-08-07 16:57:18',NULL,NULL,1),(26,8,5,1,1,1,'admin','2026-08-07 17:03:41',NULL,NULL,1),(27,8,19,1,1,1,'admin','2026-08-07 17:04:52',NULL,NULL,1),(28,5,3,1,1,1,'admin','2026-08-08 11:14:29',NULL,NULL,1),(29,8,4,1,1,1,'admin','2026-08-08 11:24:39',NULL,NULL,1),(30,24,92,2,3,1,'system','2026-10-08 13:42:36',NULL,NULL,1),(31,24,91,2,3,2,'system','2026-10-08 13:42:36',NULL,NULL,1),(32,24,67,2,3,3,'system','2026-10-08 13:42:36',NULL,NULL,1),(33,18,40,2,3,1,'system','2026-10-08 13:42:36',NULL,NULL,1),(34,11,15,1,1,1,'admin','2026-08-10 10:59:52',NULL,NULL,1),(35,18,42,2,3,3,'system','2026-10-08 13:42:36',NULL,NULL,1),(36,11,18,1,1,1,'admin','2026-08-10 11:59:40',NULL,NULL,1),(37,11,5,1,1,1,'admin','2026-08-10 12:24:24',NULL,NULL,1),(38,11,19,1,1,1,'admin','2026-08-10 15:02:17',NULL,NULL,1),(39,8,6,1,1,1,'admin','2026-08-10 16:51:20',NULL,NULL,1),(40,19,52,2,3,2,'system','2026-10-08 13:42:36',NULL,NULL,1),(41,19,53,2,3,3,'system','2026-10-08 13:42:36',NULL,NULL,1),(42,11,4,1,1,1,'admin','2026-08-11 11:59:57',NULL,NULL,1),(43,5,1,1,1,1,'admin','2026-08-11 17:29:30',NULL,NULL,1),(44,11,23,1,1,1,'admin','2026-08-12 10:17:32',NULL,NULL,1),(45,11,10,1,1,1,'admin','2026-08-12 10:22:57',NULL,NULL,1),(46,3,2,1,1,2,'system','2026-10-08 13:42:36',NULL,NULL,1),(47,11,27,1,1,1,'admin','2026-08-12 12:51:12',NULL,NULL,1),(48,11,25,1,1,1,'admin','2026-08-13 12:46:53',NULL,NULL,1),(49,8,1,1,1,1,'admin','2026-08-13 16:42:26',NULL,NULL,1),(50,2,3,1,1,1,'admin','2026-08-14 10:06:36',NULL,NULL,1),(51,8,11,1,1,1,'system','2026-08-14 11:33:22',NULL,NULL,1),(52,10,16,2,3,1,'system','2026-10-08 13:42:36',NULL,NULL,1),(53,10,17,2,3,2,'system','2026-10-08 13:42:36',NULL,NULL,1),(54,4,19,1,1,1,'admin','2026-08-14 12:23:46',NULL,NULL,1),(55,7,36,1,1,1,'admin','2026-08-18 11:58:01',NULL,NULL,1),(56,9,13,2,3,1,'system','2026-10-08 13:42:36',NULL,NULL,1),(60,16,28,1,1,1,'admin','2026-08-28 10:39:27',NULL,NULL,1),(61,16,29,1,1,2,'admin','2026-08-28 10:39:27',NULL,NULL,1),(62,16,30,1,1,3,'admin','2026-08-28 10:39:27',NULL,NULL,1),(63,23,79,2,3,1,'system','2026-10-08 13:42:36',NULL,NULL,1),(64,1,97,1,1,1,'admin','2026-09-01 10:51:33',NULL,NULL,1),(65,23,81,2,3,3,'system','2026-10-08 13:42:36',NULL,NULL,1),(66,1,82,1,1,2,'admin','2026-09-01 11:25:00',NULL,NULL,1),(67,1,83,1,1,3,'admin','2026-09-01 11:25:00',NULL,NULL,1),(68,23,84,2,3,6,'system','2026-10-08 13:42:36',NULL,NULL,1),(69,12,18,1,1,1,'system','2026-10-08 13:42:36',NULL,NULL,1),(70,12,19,1,1,2,'system','2026-10-08 13:42:36',NULL,NULL,1),(71,12,20,1,1,3,'system','2026-10-08 13:42:36',NULL,NULL,1),(72,12,21,1,1,4,'system','2026-10-08 13:42:36',NULL,NULL,1),(81,1,100,1,1,1,'system','2026-10-08 13:42:36',NULL,NULL,1),(82,1,101,1,1,2,'system','2026-10-08 13:42:36',NULL,NULL,1),(83,1,102,1,1,3,'system','2026-10-08 13:42:36',NULL,NULL,1),(84,1,103,1,1,4,'system','2026-10-08 13:42:36',NULL,NULL,1),(85,1,104,2,3,1,'system','2026-10-08 13:42:36',NULL,NULL,1),(86,1,105,2,3,2,'system','2026-10-08 13:42:36',NULL,NULL,1),(87,1,106,2,3,3,'system','2026-10-08 13:42:36',NULL,NULL,1),(88,1,107,2,3,4,'system','2026-10-08 13:42:36',NULL,NULL,1),(89,1,108,3,5,1,'system','2026-10-08 13:42:36',NULL,NULL,1),(90,1,109,3,5,2,'system','2026-10-08 13:42:36',NULL,NULL,1),(91,2,110,1,1,1,'system','2026-10-08 13:42:36',NULL,NULL,1),(92,2,111,1,1,2,'system','2026-10-08 13:42:36',NULL,NULL,1),(93,2,112,1,1,3,'system','2026-10-08 13:42:36',NULL,NULL,1),(94,2,113,1,1,4,'system','2026-10-08 13:42:36',NULL,NULL,1),(95,2,114,2,3,1,'system','2026-10-08 13:42:36',NULL,NULL,1),(96,2,115,2,3,2,'system','2026-10-08 13:42:36',NULL,NULL,1),(109,15,1,1,1,1,'admin','2026-10-14 15:46:51',NULL,NULL,1),(110,15,2,1,1,2,'admin','2026-10-14 15:46:51',NULL,NULL,1),(111,15,3,1,1,3,'admin','2026-10-14 15:46:51',NULL,NULL,1),(112,15,4,1,1,4,'admin','2026-10-14 15:46:51',NULL,NULL,1),(113,15,5,1,1,5,'admin','2026-10-14 15:48:37',NULL,NULL,1),(114,1,98,1,1,1,'admin','2026-11-02 12:11:57',NULL,NULL,1),(115,1,2,1,1,1,'admin','2026-11-02 16:04:16',NULL,NULL,1),(116,2,1,1,1,1,'admin','2026-11-05 13:01:26',NULL,NULL,1),(117,12,1,3,4,1,'admin','2026-11-05 14:56:40',NULL,NULL,1);
/*!40000 ALTER TABLE `tbl_course_subject_map` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_email_otp`
--

DROP TABLE IF EXISTS `tbl_email_otp`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_email_otp` (
  `email` varchar(255) NOT NULL,
  `otp_hash` varchar(255) NOT NULL,
  `expires_at` datetime NOT NULL,
  `attempts` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_email_otp`
--

LOCK TABLES `tbl_email_otp` WRITE;
/*!40000 ALTER TABLE `tbl_email_otp` DISABLE KEYS */;
INSERT INTO `tbl_email_otp` VALUES ('nandacumaar367@gmail.com','scrypt:32768:8:1$pLh6uBu0g1UqQMqB$c1dd9b7d1632cd0d7e0b779e0f74db526f37cc918cdaee09b145b3f7122f093a45e6054157f33e2004abd6473a5a13b6851d9d154f795c5623b1315df5ca306b','2026-11-02 15:33:24',0),('prasanthsakthivel2512@gmail.com','scrypt:32768:8:1$CF7qNtt5KqVZG42Y$7831e83e6e28c6c08c4909c502e29818ef9b7f060a9bce965ebf89f4b019828c64e2df10af4fea7ce3dcfd7919642695ae1c0de1e0f28747409652cbc1b6e567','2026-10-12 12:34:52',1),('sriramsakthi25@gmail.com','scrypt:32768:8:1$cuISivYMkyA13s42$aa9522242aa2a50bfd9bae7d1ecd53c4ad48b4e12306380cfa54b6adb56618913b0db64ffd880783d863f544574514a63e3e23396988a4c3dac3e215971535ef','2026-10-13 15:47:45',1),('sriramsakthivel251@gmail.com','scrypt:32768:8:1$HKiteiMzqf1B3ake$5b85fea1b04b0e5d76fc762aecd729ceb47d11e4ca853100db7c58ac85ba914851f87cb43cd86e1a6458bd86915fef2d376e70e3026103f5f79ce40d2b9ecec7','2026-10-12 12:38:21',0),('sriramsakthivel2512@gmail.com','scrypt:32768:8:1$EFhEDlXpmsX7S05K$47bc8cfad3c96acec2424258303e13bf1fe65336412388c05dd012438f3cfe27112a0b9dc5c3dbc52a9ecaab97fca95b741bf5a8d7077c37cc64ce694d785de8','2026-11-05 15:05:12',0),('vijipreethithanika@gmail.com','scrypt:32768:8:1$wscvUGHfWOFc42wZ$934684b9883682abff3d612e9d7ee05213599010bc9c051b1fc400360f11dc31fddd4bab9931b48a054e7efd9449e4badd5d5936dd215d9997a73fa6d77a811d','2026-10-09 10:58:37',0);
/*!40000 ALTER TABLE `tbl_email_otp` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_exam_category_master`
--

DROP TABLE IF EXISTS `tbl_exam_category_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_exam_category_master` (
  `exam_cat_id` int NOT NULL,
  `exam_cat_desc` varchar(100) DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `updated_by` varchar(50) DEFAULT NULL,
  `updated_date` datetime DEFAULT NULL,
  `status_` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`exam_cat_id`),
  CONSTRAINT `tbl_exam_category_master_chk_1` CHECK ((`exam_cat_id` between 0 and 99))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_exam_category_master`
--

LOCK TABLES `tbl_exam_category_master` WRITE;
/*!40000 ALTER TABLE `tbl_exam_category_master` DISABLE KEYS */;
INSERT INTO `tbl_exam_category_master` VALUES (1,'Main Exam (M)','system','2026-10-08 11:57:01',NULL,NULL,1),(2,'Arrear Exam (A)','system','2026-10-08 11:57:01',NULL,NULL,1);
/*!40000 ALTER TABLE `tbl_exam_category_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_exam_schedule`
--

DROP TABLE IF EXISTS `tbl_exam_schedule`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_exam_schedule` (
  `exam_sch_id` int NOT NULL AUTO_INCREMENT,
  `course_id` int NOT NULL,
  `subject_id` int NOT NULL,
  `year_id` int NOT NULL,
  `sem_id` int NOT NULL,
  `exam_date` date DEFAULT NULL,
  `exam_session_id` int DEFAULT NULL,
  `exam_cat_id` int DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `status_` varchar(20) NOT NULL DEFAULT 'Active',
  PRIMARY KEY (`exam_sch_id`),
  KEY `course_id` (`course_id`),
  KEY `subject_id` (`subject_id`),
  KEY `year_id` (`year_id`),
  KEY `sem_id` (`sem_id`),
  CONSTRAINT `tbl_exam_schedule_ibfk_1` FOREIGN KEY (`course_id`) REFERENCES `tbl_course_master` (`course_id`),
  CONSTRAINT `tbl_exam_schedule_ibfk_2` FOREIGN KEY (`subject_id`) REFERENCES `tbl_subject_master` (`subject_id`),
  CONSTRAINT `tbl_exam_schedule_ibfk_3` FOREIGN KEY (`year_id`) REFERENCES `tbl_year_master` (`year_id`),
  CONSTRAINT `tbl_exam_schedule_ibfk_4` FOREIGN KEY (`sem_id`) REFERENCES `tbl_exam_sem_master` (`sem_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_exam_schedule`
--

LOCK TABLES `tbl_exam_schedule` WRITE;
/*!40000 ALTER TABLE `tbl_exam_schedule` DISABLE KEYS */;
INSERT INTO `tbl_exam_schedule` VALUES (1,2,50,1,3,'2026-01-01',NULL,1,'Approver_TC49','2026-11-02 11:01:05','Active'),(2,2,116,1,1,'2026-02-01',NULL,NULL,'Approver_TC49','2026-11-05 15:03:56','Active');
/*!40000 ALTER TABLE `tbl_exam_schedule` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_exam_sem_master`
--

DROP TABLE IF EXISTS `tbl_exam_sem_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_exam_sem_master` (
  `sem_id` int NOT NULL,
  `sem_desc` varchar(200) DEFAULT NULL,
  `start_month` int DEFAULT NULL,
  `end_month` int DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `updated_by` varchar(50) DEFAULT NULL,
  `updated_date` datetime DEFAULT NULL,
  `status_` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`sem_id`),
  KEY `fk_exam_sem_start_month` (`start_month`),
  KEY `fk_exam_sem_end_month` (`end_month`),
  CONSTRAINT `fk_exam_sem_end_month` FOREIGN KEY (`end_month`) REFERENCES `tbl_month_master` (`month_id`),
  CONSTRAINT `fk_exam_sem_start_month` FOREIGN KEY (`start_month`) REFERENCES `tbl_month_master` (`month_id`),
  CONSTRAINT `tbl_exam_sem_master_chk_1` CHECK ((`sem_id` between 0 and 99))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_exam_sem_master`
--

LOCK TABLES `tbl_exam_sem_master` WRITE;
/*!40000 ALTER TABLE `tbl_exam_sem_master` DISABLE KEYS */;
INSERT INTO `tbl_exam_sem_master` VALUES (1,'First Semester',7,12,'system','2026-06-18 00:35:57',NULL,NULL,1),(2,'Second Semester',1,5,'system','2026-06-18 00:35:57',NULL,NULL,1),(3,'Third Semester',7,12,'system','2026-06-18 00:35:57',NULL,NULL,1),(4,'Fourth Semester',1,5,'system','2026-06-18 00:35:57',NULL,NULL,1),(5,'Fifth Semester',7,12,'system','2026-06-18 00:35:57',NULL,NULL,1),(6,'Sixth Semester',1,5,'system','2026-06-18 00:35:57',NULL,NULL,1),(7,'Seventh Semester',7,12,'system','2026-06-18 00:35:57',NULL,NULL,1),(8,'Eighth Semester',1,5,'system','2026-06-18 00:35:57',NULL,NULL,1);
/*!40000 ALTER TABLE `tbl_exam_sem_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_exam_session_master`
--

DROP TABLE IF EXISTS `tbl_exam_session_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_exam_session_master` (
  `exam_session_id` int NOT NULL,
  `exam_session_desc` varchar(100) DEFAULT NULL,
  `exam_session_abr` varchar(10) DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `updated_by` varchar(50) DEFAULT NULL,
  `updated_date` datetime DEFAULT NULL,
  `status_` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`exam_session_id`),
  CONSTRAINT `tbl_exam_session_master_chk_1` CHECK ((`exam_session_id` between 0 and 99))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_exam_session_master`
--

LOCK TABLES `tbl_exam_session_master` WRITE;
/*!40000 ALTER TABLE `tbl_exam_session_master` DISABLE KEYS */;
INSERT INTO `tbl_exam_session_master` VALUES (1,'Forenoon','FN','system','2026-10-08 11:57:18',NULL,NULL,1),(2,'Afternoon','AN','system','2026-10-08 11:57:18',NULL,NULL,1);
/*!40000 ALTER TABLE `tbl_exam_session_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_exam_type_master`
--

DROP TABLE IF EXISTS `tbl_exam_type_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_exam_type_master` (
  `exam_type_id` int NOT NULL,
  `exam_type_desc` varchar(100) DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `updated_by` varchar(50) DEFAULT NULL,
  `updated_date` datetime DEFAULT NULL,
  `status_` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`exam_type_id`),
  CONSTRAINT `tbl_exam_type_master_chk_1` CHECK ((`exam_type_id` between 0 and 99))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_exam_type_master`
--

LOCK TABLES `tbl_exam_type_master` WRITE;
/*!40000 ALTER TABLE `tbl_exam_type_master` DISABLE KEYS */;
INSERT INTO `tbl_exam_type_master` VALUES (1,'Internal Assessment (IA)','system','2026-08-08 10:56:31',NULL,NULL,1),(2,'External Assessment (EA)','system','2026-08-08 10:56:31',NULL,NULL,1),(3,'Theory / Practical (TH)','system','2026-08-08 10:56:31',NULL,NULL,1);
/*!40000 ALTER TABLE `tbl_exam_type_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_feedback`
--

DROP TABLE IF EXISTS `tbl_feedback`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_feedback` (
  `feedback_id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `category` varchar(50) NOT NULL,
  `message` text NOT NULL,
  `status_` varchar(20) NOT NULL DEFAULT 'New',
  `created_date` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `reviewed_by` varchar(100) DEFAULT NULL,
  `reviewed_date` datetime DEFAULT NULL,
  PRIMARY KEY (`feedback_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_feedback`
--

LOCK TABLES `tbl_feedback` WRITE;
/*!40000 ALTER TABLE `tbl_feedback` DISABLE KEYS */;
/*!40000 ALTER TABLE `tbl_feedback` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_inst_course_map`
--

DROP TABLE IF EXISTS `tbl_inst_course_map`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_inst_course_map` (
  `inst_course_id` int NOT NULL,
  `inst_id` int NOT NULL,
  `course_id` int NOT NULL,
  `duration` int DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `updated_by` varchar(50) DEFAULT NULL,
  `updated_date` datetime DEFAULT NULL,
  `status_` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`inst_course_id`),
  UNIQUE KEY `uq_inst_course_map` (`inst_id`,`course_id`),
  KEY `fk_inst_course_map_course` (`course_id`),
  CONSTRAINT `fk_inst_course_map_course` FOREIGN KEY (`course_id`) REFERENCES `tbl_course_master` (`course_id`),
  CONSTRAINT `fk_inst_course_map_inst` FOREIGN KEY (`inst_id`) REFERENCES `tbl_inst_master` (`inst_id`),
  CONSTRAINT `tbl_inst_course_map_chk_1` CHECK ((`inst_course_id` between 0 and 9999999999))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_inst_course_map`
--

LOCK TABLES `tbl_inst_course_map` WRITE;
/*!40000 ALTER TABLE `tbl_inst_course_map` DISABLE KEYS */;
INSERT INTO `tbl_inst_course_map` VALUES (7,12,1,NULL,'admin','2026-08-06 15:08:46',NULL,NULL,1),(8,12,2,NULL,'admin','2026-08-07 12:45:14',NULL,NULL,1),(9,12,3,NULL,'admin','2026-08-07 12:58:54',NULL,NULL,1),(10,12,4,NULL,'admin','2026-08-07 12:58:54',NULL,NULL,1),(11,12,6,NULL,'admin','2026-08-07 13:07:26',NULL,NULL,1),(14,12,8,NULL,'admin','2026-08-07 15:32:05',NULL,NULL,1),(15,10,1,NULL,'admin','2026-08-10 17:02:41',NULL,NULL,1),(26,12,7,NULL,'system','2026-08-14 11:41:51',NULL,NULL,1),(27,12,9,NULL,'system','2026-08-14 11:41:52',NULL,NULL,1),(28,12,10,NULL,'system','2026-08-14 11:41:52',NULL,NULL,1),(38,32,1,NULL,'admin','2026-09-01 10:48:32',NULL,NULL,1),(39,32,2,NULL,'admin','2026-09-01 10:48:32',NULL,NULL,1),(40,48,1,NULL,'admin','2026-09-01 10:57:20',NULL,NULL,1),(41,48,2,NULL,'admin','2026-09-01 10:57:20',NULL,NULL,1),(46,5,1,3,'system','2026-10-08 13:41:16',NULL,NULL,1),(47,5,2,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(48,7,3,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(49,8,4,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(50,18,21,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(51,18,20,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(52,18,16,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(53,18,22,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(54,19,24,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(55,19,16,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(56,19,25,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(57,19,20,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(58,19,3,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(59,19,10,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(60,19,22,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(61,19,11,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(62,5,20,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(63,5,16,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(64,11,10,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(65,11,9,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(66,14,23,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(67,7,16,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(68,7,21,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(69,7,20,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(73,13,12,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(74,17,19,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(75,17,18,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(78,7,1,3,'system','2026-10-08 13:41:16',NULL,NULL,1),(79,8,1,3,'system','2026-10-08 13:41:16',NULL,NULL,1),(80,15,1,3,'system','2026-10-08 13:41:16',NULL,NULL,1),(82,9,1,3,'system','2026-10-08 13:41:16',NULL,NULL,1),(84,9,2,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(86,15,2,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(87,8,2,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(89,16,2,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(90,19,2,2,'system','2026-10-08 13:41:16',NULL,NULL,1),(95,49,1,3,'admin','2026-10-12 15:18:12',NULL,NULL,1),(96,49,2,3,'admin','2026-10-12 15:18:12',NULL,NULL,1),(97,49,3,3,'admin','2026-10-12 15:18:12',NULL,NULL,1),(98,49,4,3,'admin','2026-10-12 15:18:12',NULL,NULL,1),(99,49,5,3,'admin','2026-10-12 15:18:12',NULL,NULL,1),(102,12,5,2,'admin','2026-11-02 10:22:14',NULL,NULL,1),(103,12,11,2,'admin','2026-11-02 10:22:14',NULL,NULL,1),(106,12,17,3,'admin','2026-11-02 12:20:17',NULL,NULL,1),(107,12,12,2,'admin','2026-11-02 12:25:38',NULL,NULL,1);
/*!40000 ALTER TABLE `tbl_inst_course_map` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_inst_master`
--

DROP TABLE IF EXISTS `tbl_inst_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_inst_master` (
  `inst_id` int NOT NULL,
  `inst_name` varchar(200) DEFAULT NULL,
  `inst_abbr` varchar(30) DEFAULT NULL,
  `inst_email` varchar(255) DEFAULT NULL,
  `bome_status` int DEFAULT NULL,
  `boen_status` int DEFAULT NULL,
  `region_id` int DEFAULT NULL,
  `cat_id` int DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `updated_by` varchar(50) DEFAULT NULL,
  `updated_date` datetime DEFAULT NULL,
  `status_` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`inst_id`),
  KEY `fk_inst_region` (`region_id`),
  KEY `fk_inst_category` (`cat_id`),
  CONSTRAINT `fk_inst_category` FOREIGN KEY (`cat_id`) REFERENCES `tbl_category_master` (`cat_id`),
  CONSTRAINT `fk_inst_region` FOREIGN KEY (`region_id`) REFERENCES `tbl_region_master` (`region_id`),
  CONSTRAINT `tbl_inst_master_chk_1` CHECK ((`inst_id` between 0 and 99999)),
  CONSTRAINT `tbl_inst_master_chk_2` CHECK ((`bome_status` between 0 and 9)),
  CONSTRAINT `tbl_inst_master_chk_3` CHECK ((`boen_status` between 0 and 9))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_inst_master`
--

LOCK TABLES `tbl_inst_master` WRITE;
/*!40000 ALTER TABLE `tbl_inst_master` DISABLE KEYS */;
INSERT INTO `tbl_inst_master` VALUES (5,'Vinayaka Missions College of Paramedical Sciences','VMP',NULL,1,0,1,2,'system','2026-06-18 00:36:05',NULL,NULL,1),(6,'Pondicherry University Community College','PUCC',NULL,1,0,1,1,'system','2026-06-18 00:36:05',NULL,NULL,1),(7,'Sri Venkateswaraa College of Paramedical Sciences','SVCPS',NULL,1,0,1,2,'system','2026-06-18 00:36:05',NULL,NULL,1),(8,'College of Nursing, East Coast Institute of Medical Sciences','ECIMS',NULL,1,0,1,3,'system','2026-06-18 00:36:05',NULL,NULL,1),(9,'Immaculate Institute of Health Sciences','IIHS',NULL,1,0,1,2,'system','2026-06-18 00:36:05',NULL,NULL,1),(10,'Vinayaka Missions College of Nursing','VMK',NULL,1,0,1,3,'system','2026-06-18 00:36:05',NULL,NULL,1),(11,'Aravind Eye Hospitals Post Graduate Institute of Ophthalmology','AEH',NULL,1,0,1,5,'system','2026-06-18 00:36:05',NULL,NULL,1),(12,'A.G. Padmavathi College of Nursing','AGP',NULL,1,0,1,3,'system','2026-06-18 00:36:05','admin','2026-08-19 11:26:51',1),(13,'Rajiv Gandhi Ayurveda Medical College','RGAMC',NULL,1,0,1,6,'system','2026-06-18 00:36:05',NULL,NULL,1),(14,'Shri Venkateshwara College of Pharmacy','SVCP',NULL,1,0,1,7,'system','2026-06-18 00:36:05',NULL,NULL,1),(15,'East Coast Institute of Paramedical Sciences, Puducherry','ICON',NULL,1,0,1,2,'system','2026-10-08 12:03:11',NULL,NULL,1),(16,'RAAK COLLEGE OF NURSING, PUDUCHERRY','RAAK',NULL,1,1,1,3,'system','2026-06-18 00:36:05','admin','2026-08-28 11:01:39',1),(17,'Mahatma Gandhi Postgraduate Institute of Dental Sciences','MGDC',NULL,1,0,1,4,'system','2026-06-18 00:36:05',NULL,NULL,1),(18,'School of Allied Health Sciences, IGGGGH & PGI','SAHS',NULL,1,0,1,2,'system','2026-06-18 00:36:05',NULL,NULL,1),(19,'Annai Abirami Community College of Health Sciences','AA',NULL,1,0,2,2,'system','2026-10-08 12:02:35',NULL,NULL,1),(20,'Coast Institute of Allied Health Sciences, East College of Medical Sciences','CIAHS',NULL,1,0,1,2,'system','2026-06-18 00:36:05',NULL,NULL,1),(32,'A.G. PADMAVATHI COLLEGE OF NURSING , PUDUCHERRY',NULL,NULL,0,1,1,3,'admin','2026-08-25 10:52:19','admin','2026-08-28 11:01:11',1),(36,'VINAYAKA MISSION’S COLLEGE OF PARAMEDICAL SCIENCES, PUDUCHERRY',NULL,NULL,0,1,1,3,'admin','2026-08-28 10:48:05',NULL,NULL,1),(37,'CHRIST COLLEGE OF NURSING, PUDUCHERRY',NULL,NULL,0,1,1,3,'admin','2026-08-28 10:57:53','admin','2026-08-28 11:02:39',1),(38,'VINAYAKA MISSION’S COLLEGE OF NURSING, KARAIKAL',NULL,NULL,0,1,2,3,'admin','2026-08-28 10:57:53',NULL,NULL,1),(40,'INDIRANI COLLEGE OF NURSING, PUDUCHERRY',NULL,NULL,0,1,1,3,'admin','2026-08-28 11:00:05',NULL,NULL,1),(41,'COLLEGE OF NURSING, EAST COAST INSTITUTE OF MEDICAL SCIENCES, PUDUCHERRY',NULL,NULL,0,1,1,3,'admin','2026-08-28 11:00:35',NULL,NULL,1),(42,'MOTHER THERESA POST GRADUATE & RESEARCH INSTITUTE OF HEALTH SCIENCES, PUDUCHERRY',NULL,NULL,0,1,1,3,'admin','2026-08-28 11:25:02',NULL,NULL,1),(45,'MOTHER THERESA POST GRADUATE & RESEARCH INSTITUTE OF HEALTH SCIENCES, KARAIKAL',NULL,NULL,0,1,2,3,'admin','2026-08-28 11:25:56',NULL,NULL,1),(46,'MOTHER THERESA POST GRADUATE & RESEARCH INSTITUTE OF HEALTH SCIENCES, YANAM',NULL,NULL,0,1,4,3,'admin','2026-08-28 11:26:54',NULL,NULL,1),(47,'IMMACULATE INSTITUTE OF HEALTH SCIENCES, KARAIKAL',NULL,NULL,0,1,2,3,'admin','2026-08-28 11:28:02',NULL,NULL,1),(48,'ANNAI ABIRAMI COMMUNITY COLLEGE OF HEALTH SCIENCES, KARAIKAL',NULL,NULL,0,1,2,3,'admin','2026-08-28 11:28:50',NULL,NULL,1),(49,'TEST COLLEGE','TEC','savikingart@gmail.com',1,0,1,1,'admin','2026-10-08 15:18:56',NULL,NULL,1);
/*!40000 ALTER TABLE `tbl_inst_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_marks_category_master`
--

DROP TABLE IF EXISTS `tbl_marks_category_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_marks_category_master` (
  `marks_cat_id` int NOT NULL,
  `marks_cat_desc` varchar(100) DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `updated_by` varchar(50) DEFAULT NULL,
  `updated_date` datetime DEFAULT NULL,
  `status_` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`marks_cat_id`),
  CONSTRAINT `tbl_marks_category_master_chk_1` CHECK ((`marks_cat_id` between 0 and 99))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_marks_category_master`
--

LOCK TABLES `tbl_marks_category_master` WRITE;
/*!40000 ALTER TABLE `tbl_marks_category_master` DISABLE KEYS */;
INSERT INTO `tbl_marks_category_master` VALUES (1,'Distinction','system','2026-10-08 11:58:10',NULL,NULL,1),(2,'First Division','system','2026-10-08 11:58:10',NULL,NULL,1),(3,'Second Division','system','2026-10-08 11:58:10',NULL,NULL,1),(4,'Third Division','system','2026-10-08 11:58:10',NULL,NULL,1),(5,'Pass','system','2026-10-08 11:58:10',NULL,NULL,1),(6,'Fail','system','2026-10-08 11:58:10',NULL,NULL,1);
/*!40000 ALTER TABLE `tbl_marks_category_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_month_master`
--

DROP TABLE IF EXISTS `tbl_month_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_month_master` (
  `month_id` int NOT NULL,
  `month_desc` varchar(100) DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `updated_by` varchar(50) DEFAULT NULL,
  `updated_date` datetime DEFAULT NULL,
  `status_` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`month_id`),
  CONSTRAINT `tbl_month_master_chk_1` CHECK ((`month_id` between 0 and 99))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_month_master`
--

LOCK TABLES `tbl_month_master` WRITE;
/*!40000 ALTER TABLE `tbl_month_master` DISABLE KEYS */;
INSERT INTO `tbl_month_master` VALUES (1,'January','system','2026-06-18 00:35:53',NULL,NULL,1),(2,'February','system','2026-06-18 00:35:53',NULL,NULL,1),(3,'March','system','2026-06-18 00:35:53',NULL,NULL,1),(4,'April','system','2026-06-18 00:35:53',NULL,NULL,1),(5,'May','system','2026-06-18 00:35:53',NULL,NULL,1),(6,'June','system','2026-06-18 00:35:53',NULL,NULL,1),(7,'July','system','2026-06-18 00:35:53',NULL,NULL,1),(8,'August','system','2026-06-18 00:35:53',NULL,NULL,1),(9,'September','system','2026-06-18 00:35:53',NULL,NULL,1),(10,'October','system','2026-06-18 00:35:53',NULL,NULL,1),(11,'November','system','2026-06-18 00:35:53',NULL,NULL,1),(12,'December','system','2026-06-18 00:35:53',NULL,NULL,1);
/*!40000 ALTER TABLE `tbl_month_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_pending_changes`
--

DROP TABLE IF EXISTS `tbl_pending_changes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_pending_changes` (
  `change_id` int NOT NULL AUTO_INCREMENT,
  `entity_type` varchar(30) NOT NULL,
  `action` varchar(10) NOT NULL,
  `entity_id` int DEFAULT NULL,
  `institution_id` int NOT NULL,
  `payload_json` json DEFAULT NULL,
  `status_` varchar(20) NOT NULL DEFAULT 'Pending',
  `requested_by` varchar(50) DEFAULT NULL,
  `requested_date` datetime DEFAULT NULL,
  `reviewed_by` varchar(50) DEFAULT NULL,
  `reviewed_date` datetime DEFAULT NULL,
  `review_note` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`change_id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_pending_changes`
--

LOCK TABLES `tbl_pending_changes` WRITE;
/*!40000 ALTER TABLE `tbl_pending_changes` DISABLE KEYS */;
INSERT INTO `tbl_pending_changes` VALUES (4,'internal_marks','create',2,49,'{\"semId\": 1, \"result\": \"Fail\", \"yearId\": 1, \"courseId\": 2, \"examDate\": \"feb-march 2026\", \"isAbsent\": false, \"examCatId\": null, \"passMarks\": 43, \"studentId\": 19, \"subjectId\": 116, \"totalMarks\": 56, \"scoredMarks\": 30, \"admissionYear\": \"2026\", \"examSessionId\": null}','Approved','Creator_TC49','2026-11-05 15:03:13','Approver_TC49','2026-11-05 15:03:56',NULL);
/*!40000 ALTER TABLE `tbl_pending_changes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_region_master`
--

DROP TABLE IF EXISTS `tbl_region_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_region_master` (
  `region_id` int NOT NULL,
  `region_desc` varchar(200) DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `updated_by` varchar(50) DEFAULT NULL,
  `updated_date` datetime DEFAULT NULL,
  `status_` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`region_id`),
  CONSTRAINT `tbl_region_master_chk_1` CHECK ((`region_id` between 0 and 99))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_region_master`
--

LOCK TABLES `tbl_region_master` WRITE;
/*!40000 ALTER TABLE `tbl_region_master` DISABLE KEYS */;
INSERT INTO `tbl_region_master` VALUES (1,'Puducherry','system','2026-06-18 00:35:46',NULL,NULL,1),(2,'Karaikal','system','2026-06-18 00:35:46',NULL,NULL,1),(3,'Mahe','system','2026-06-18 00:35:46',NULL,NULL,1),(4,'Yanam','system','2026-06-18 00:35:46',NULL,NULL,1);
/*!40000 ALTER TABLE `tbl_region_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_student_det`
--

DROP TABLE IF EXISTS `tbl_student_det`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_student_det` (
  `student_id` int NOT NULL AUTO_INCREMENT,
  `student_reg_no` varchar(50) DEFAULT NULL,
  `student_name` varchar(300) NOT NULL,
  `student_dob` date DEFAULT NULL,
  `admission_year` date DEFAULT NULL,
  `student_father_name` varchar(300) DEFAULT NULL,
  `student_address` varchar(300) DEFAULT NULL,
  `student_email` varchar(100) DEFAULT NULL,
  `student_mobile` varchar(20) DEFAULT NULL,
  `student_gender` varchar(10) DEFAULT NULL,
  `student_photo` varchar(255) DEFAULT NULL,
  `region_id` int DEFAULT NULL,
  `student_other_state` varchar(100) DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `status_` varchar(20) NOT NULL DEFAULT 'Active',
  PRIMARY KEY (`student_id`),
  KEY `region_id` (`region_id`),
  CONSTRAINT `tbl_student_det_ibfk_1` FOREIGN KEY (`region_id`) REFERENCES `tbl_region_master` (`region_id`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_student_det`
--

LOCK TABLES `tbl_student_det` WRITE;
/*!40000 ALTER TABLE `tbl_student_det` DISABLE KEYS */;
INSERT INTO `tbl_student_det` VALUES (2,'C0001','Lilly','2026-06-04',NULL,'D','Puducherry','lilly@gmail.com','9479437934',NULL,NULL,2,NULL,'Creator_C26','2026-08-14 11:01:25','Active'),(3,'SMT0001','Bala','2019-07-14',NULL,'Balu','17 Thiru nagar, Thavalakuppam, Puducherry ','bala.mygov@gmail.com','9564782145',NULL,NULL,1,NULL,'Creator_SMT27','2026-08-14 11:47:49','Active'),(4,'C0002','Lara','2026-08-06',NULL,'D','Puducherry','lara@gmail.com','7957498798',NULL,NULL,1,NULL,'Creator_C26','2026-08-14 11:54:02','Active'),(5,'C0003','Ramya','2026-08-11',NULL,'D','Puducherry','ramya@gmail.com','8979676687',NULL,NULL,2,NULL,'Creator_C26','2026-08-14 16:04:25','Active'),(6,'SMT0002','Savitha','2000-01-14',NULL,'Sathish','4 kovil street, Puducherry','savitha1234@gmail.com','8565426468',NULL,NULL,3,NULL,'Creator_SMT27','2026-08-14 16:20:51','Active'),(7,'SMT0003','Mani','1999-01-14',NULL,'Krishna','5 Kovil street, Puducherry','bala1234@gmail.com','9541386531',NULL,NULL,4,NULL,'Creator_SMT27','2026-08-14 16:22:02','Active'),(8,'SMC0001','sriram','2026-08-18',NULL,'sakthi','karapakkam','sriramsakthivel2512@gmail.com','8056444576',NULL,NULL,1,NULL,'Creator_SMC28','2026-08-18 12:28:43','Active'),(9,'SMC0002','ramu','2026-08-03',NULL,'somu','22kalpakkam','sriramsakthivel2512@gmail.com','8056444575',NULL,NULL,2,NULL,'Creator_SMC28','2026-08-18 12:35:40','Active'),(10,'M0001','KUMAR','2008-07-02',NULL,'KANNAN','PUDUCHERRY','NAK@GMAIL.COM','9487622625',NULL,NULL,1,NULL,'Creator_M32','2026-08-25 11:09:58','Active'),(11,'M0002','RAM','2005-12-02',NULL,'PALANI','PUDUCHERRY','RAM@GMAIL.COM','9487622925',NULL,NULL,1,NULL,'Creator_M32','2026-08-25 11:19:14','Active'),(12,'SI0001','arunkumar','2009-12-10',NULL,'kumar','puduchery','arun@gmail.com','9487622525',NULL,NULL,1,NULL,'Creator_SI35','2026-08-28 10:43:30','Active'),(13,'S0001','KATHIR','2008-07-02',NULL,'KUMAR','PUDUCHERRY','','9487622625','Male','student_photos/student_13_81e5d01b.jpg',1,NULL,'Creator_S55','2026-09-01 11:39:34','Active'),(15,'MMC0001','SRIRAM S','2004-06-15','2026-10-15','SAKTHI','KARAPAKKAM, Kanchipuram, Tamil Nadu - 600097','prasanthsakthivel2000@gmail.com','6369394675','Male','student_photos/student_15_af8d67a4.jpeg',NULL,'Tamil Nadu','Creator_MMC54','2026-10-15 10:39:25','Active'),(18,'APC0001','GURU','2002-12-03','2025-09-02','RAMASAMY','PUDUCHERRY, Pondicherry, Pondicherry - 605007','boenpuducherry@gmail.com','9487622725','Male','student_photos/student_18_5bda7ed5.jpg',NULL,'Pondicherry','Creator_APC50','2026-11-02 12:45:36','Active'),(19,'TC0001','SAVITHA','2003-09-09','2026-11-05','R',NULL,NULL,NULL,'Female','student_photos/student_19_f305f3d9.jpg',NULL,NULL,'Creator_TC49','2026-11-05 14:30:24','Active'),(20,'TC0002','RAGUL','2007-06-04','2026-11-05','RAVI',NULL,NULL,NULL,'Male','student_photos/student_20_f6a719d9.jpeg',NULL,NULL,'Creator_TC49','2026-11-05 15:02:13','Active');
/*!40000 ALTER TABLE `tbl_student_det` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_student_documents`
--

DROP TABLE IF EXISTS `tbl_student_documents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_student_documents` (
  `doc_id` int NOT NULL AUTO_INCREMENT,
  `student_id` int NOT NULL,
  `doc_type` varchar(30) NOT NULL,
  `file_path` varchar(255) NOT NULL,
  `uploaded_date` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`doc_id`),
  UNIQUE KEY `uq_student_doc` (`student_id`,`doc_type`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_student_documents`
--

LOCK TABLES `tbl_student_documents` WRITE;
/*!40000 ALTER TABLE `tbl_student_documents` DISABLE KEYS */;
INSERT INTO `tbl_student_documents` VALUES (1,19,'tc12','student_docs/student_19_tc12_68b84b8a.pdf','2026-11-05 14:30:24'),(2,19,'marksheet12','student_docs/student_19_marksheet12_4342105d.pdf','2026-11-05 14:30:25'),(3,20,'tc12','student_docs/student_20_tc12_abf3d438.png','2026-11-05 15:02:13'),(4,20,'marksheet12','student_docs/student_20_marksheet12_fd769826.jpeg','2026-11-05 15:02:13');
/*!40000 ALTER TABLE `tbl_student_documents` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_student_enrol`
--

DROP TABLE IF EXISTS `tbl_student_enrol`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_student_enrol` (
  `student_enrol_id` int NOT NULL AUTO_INCREMENT,
  `student_id` int NOT NULL,
  `inst_id` int NOT NULL,
  `course_id` int NOT NULL,
  `year_id` int NOT NULL,
  `student_reg_no` varchar(50) DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `status_` varchar(20) NOT NULL DEFAULT 'Active',
  PRIMARY KEY (`student_enrol_id`),
  KEY `student_id` (`student_id`),
  KEY `inst_id` (`inst_id`),
  KEY `course_id` (`course_id`),
  KEY `year_id` (`year_id`),
  CONSTRAINT `tbl_student_enrol_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `tbl_student_det` (`student_id`),
  CONSTRAINT `tbl_student_enrol_ibfk_2` FOREIGN KEY (`inst_id`) REFERENCES `tbl_inst_master` (`inst_id`),
  CONSTRAINT `tbl_student_enrol_ibfk_3` FOREIGN KEY (`course_id`) REFERENCES `tbl_course_master` (`course_id`),
  CONSTRAINT `tbl_student_enrol_ibfk_4` FOREIGN KEY (`year_id`) REFERENCES `tbl_year_master` (`year_id`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_student_enrol`
--

LOCK TABLES `tbl_student_enrol` WRITE;
/*!40000 ALTER TABLE `tbl_student_enrol` DISABLE KEYS */;
INSERT INTO `tbl_student_enrol` VALUES (10,10,32,1,1,'M0001','Creator_M32','2026-08-25 11:09:58','Active'),(11,11,32,1,1,'M0002','Creator_M32','2026-08-25 11:19:14','Active'),(19,19,49,2,1,'TC0001','Creator_TC49','2026-11-05 14:30:24','Active'),(20,20,49,5,1,'TC0002','Creator_TC49','2026-11-05 15:02:13','Active');
/*!40000 ALTER TABLE `tbl_student_enrol` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_student_marks`
--

DROP TABLE IF EXISTS `tbl_student_marks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_student_marks` (
  `student_marks_id` int NOT NULL AUTO_INCREMENT,
  `student_id` int NOT NULL,
  `subject_id` int NOT NULL,
  `exam_type_id` int NOT NULL,
  `exam_cat_id` int DEFAULT NULL,
  `marks_obtain` decimal(10,2) DEFAULT NULL,
  `exam_date` date DEFAULT NULL,
  `total_marks` decimal(10,2) DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `status_` varchar(20) NOT NULL DEFAULT 'Active',
  PRIMARY KEY (`student_marks_id`),
  KEY `student_id` (`student_id`),
  KEY `subject_id` (`subject_id`),
  KEY `exam_type_id` (`exam_type_id`),
  CONSTRAINT `tbl_student_marks_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `tbl_student_det` (`student_id`),
  CONSTRAINT `tbl_student_marks_ibfk_2` FOREIGN KEY (`subject_id`) REFERENCES `tbl_subject_master` (`subject_id`),
  CONSTRAINT `tbl_student_marks_ibfk_3` FOREIGN KEY (`exam_type_id`) REFERENCES `tbl_exam_type_master` (`exam_type_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_student_marks`
--

LOCK TABLES `tbl_student_marks` WRITE;
/*!40000 ALTER TABLE `tbl_student_marks` DISABLE KEYS */;
INSERT INTO `tbl_student_marks` VALUES (2,19,116,1,NULL,30.00,'2026-02-01',56.00,'Approver_TC49','2026-11-05 15:03:56','Active');
/*!40000 ALTER TABLE `tbl_student_marks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_student_master`
--

DROP TABLE IF EXISTS `tbl_student_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_student_master` (
  `student_id` int NOT NULL AUTO_INCREMENT,
  `student_name` varchar(150) NOT NULL,
  `register_no` varchar(50) DEFAULT NULL,
  `inst_id` int NOT NULL,
  `course_id` int NOT NULL,
  `term` varchar(50) DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `updated_by` varchar(50) DEFAULT NULL,
  `updated_date` datetime DEFAULT NULL,
  `status_` varchar(20) NOT NULL DEFAULT 'Active',
  PRIMARY KEY (`student_id`),
  KEY `inst_id` (`inst_id`),
  KEY `course_id` (`course_id`),
  CONSTRAINT `tbl_student_master_ibfk_1` FOREIGN KEY (`inst_id`) REFERENCES `tbl_inst_master` (`inst_id`),
  CONSTRAINT `tbl_student_master_ibfk_2` FOREIGN KEY (`course_id`) REFERENCES `tbl_course_master` (`course_id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_student_master`
--

LOCK TABLES `tbl_student_master` WRITE;
/*!40000 ALTER TABLE `tbl_student_master` DISABLE KEYS */;
/*!40000 ALTER TABLE `tbl_student_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_subject_marks`
--

DROP TABLE IF EXISTS `tbl_subject_marks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_subject_marks` (
  `id` int NOT NULL AUTO_INCREMENT,
  `course_subject_id` int NOT NULL,
  `exam_type_id` int NOT NULL,
  `max_marks` int NOT NULL DEFAULT '0',
  `pass_marks` int NOT NULL DEFAULT '0',
  `total_marks` int NOT NULL DEFAULT '100',
  `effective_date` date DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `exam_type_id` (`exam_type_id`),
  KEY `tbl_subject_marks_ibfk_1` (`course_subject_id`),
  CONSTRAINT `tbl_subject_marks_ibfk_1` FOREIGN KEY (`course_subject_id`) REFERENCES `tbl_course_subject_map` (`course_subject_id`) ON DELETE CASCADE,
  CONSTRAINT `tbl_subject_marks_ibfk_2` FOREIGN KEY (`exam_type_id`) REFERENCES `tbl_exam_type_master` (`exam_type_id`)
) ENGINE=InnoDB AUTO_INCREMENT=145 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_subject_marks`
--

LOCK TABLES `tbl_subject_marks` WRITE;
/*!40000 ALTER TABLE `tbl_subject_marks` DISABLE KEYS */;
INSERT INTO `tbl_subject_marks` VALUES (1,28,1,40,20,100,'2026-08-04'),(2,28,2,60,30,100,'2026-08-04'),(3,28,3,50,25,100,'2026-08-04'),(4,29,1,60,30,100,'2026-08-04'),(5,29,2,40,20,100,'2026-08-04'),(6,29,3,20,10,100,'2026-08-04'),(32,34,1,60,30,100,'2026-08-03'),(33,34,2,40,20,100,'2026-08-03'),(37,15,1,100,100,100,'2026-08-04'),(38,36,1,100,20,100,'2026-08-04'),(42,38,1,90,50,100,'2026-08-11'),(43,38,2,5,4,100,'2026-08-11'),(44,38,3,5,3,100,'2026-08-11'),(51,39,1,60,35,100,'2026-08-11'),(52,39,2,40,15,100,'2026-08-11'),(59,42,1,60,40,100,'2026-08-14'),(60,42,3,40,22,100,'2026-08-14'),(61,43,1,40,20,100,'2026-08-05'),(62,43,2,50,10,100,'2026-08-05'),(63,43,3,10,10,100,'2026-08-05'),(66,45,1,100,100,100,'2026-08-05'),(67,44,1,100,50,160,'2026-08-12'),(68,44,2,60,10,160,'2026-08-12'),(73,37,1,50,30,100,'2026-08-09'),(74,37,2,40,10,100,'2026-08-09'),(75,37,3,10,2,100,'2026-08-09'),(78,47,1,100,70,100,'2026-08-06'),(81,49,1,50,25,100,'2026-08-13'),(82,49,2,50,25,100,'2026-08-13'),(83,48,1,40,10,100,'2026-08-05'),(84,48,2,60,30,100,'2026-08-05'),(87,50,1,60,20,100,'2026-08-02'),(88,50,2,40,20,100,'2026-08-02'),(95,51,1,20,17,100,'2026-08-14'),(96,51,2,50,35,100,'2026-08-14'),(97,51,3,30,24,100,'2026-08-14'),(102,54,1,50,30,100,'2026-08-13'),(103,54,2,50,10,100,'2026-08-13'),(106,55,1,25,15,100,'2026-08-18'),(107,55,2,75,25,100,'2026-08-18'),(108,64,1,25,13,100,NULL),(109,64,2,75,33,100,NULL),(114,67,1,25,13,100,NULL),(115,67,2,75,33,100,NULL),(118,66,1,25,14,100,'2026-09-17'),(119,66,2,75,33,100,'2026-09-17'),(132,109,1,50,30,100,NULL),(133,109,2,50,20,100,NULL),(134,113,1,20,5,100,NULL),(135,113,2,80,45,100,NULL),(136,88,1,50,30,100,NULL),(137,88,2,50,30,100,NULL),(138,56,1,50,30,100,NULL),(139,56,2,50,30,100,NULL),(142,116,1,56,43,56,NULL),(143,117,1,566,66,632,NULL),(144,117,2,66,66,632,NULL);
/*!40000 ALTER TABLE `tbl_subject_marks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_subject_marks_log`
--

DROP TABLE IF EXISTS `tbl_subject_marks_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_subject_marks_log` (
  `log_id` int NOT NULL AUTO_INCREMENT,
  `course_subject_id` int NOT NULL,
  `exam_type_id` int NOT NULL,
  `old_max_marks` int DEFAULT NULL,
  `old_pass_marks` int DEFAULT NULL,
  `old_total_marks` int DEFAULT NULL,
  `new_max_marks` int DEFAULT NULL,
  `new_pass_marks` int DEFAULT NULL,
  `new_total_marks` int DEFAULT NULL,
  `action_` varchar(10) NOT NULL,
  `signature_name` varchar(100) DEFAULT NULL,
  `signed_by` varchar(50) DEFAULT NULL,
  `signed_payload` text,
  `signature_` text,
  `signed_date` datetime DEFAULT NULL,
  `changed_by` varchar(50) DEFAULT NULL,
  `changed_date` datetime DEFAULT NULL,
  PRIMARY KEY (`log_id`),
  KEY `course_subject_id` (`course_subject_id`),
  KEY `exam_type_id` (`exam_type_id`),
  CONSTRAINT `tbl_subject_marks_log_ibfk_1` FOREIGN KEY (`course_subject_id`) REFERENCES `tbl_course_subject_map` (`course_subject_id`),
  CONSTRAINT `tbl_subject_marks_log_ibfk_2` FOREIGN KEY (`exam_type_id`) REFERENCES `tbl_exam_type_master` (`exam_type_id`)
) ENGINE=InnoDB AUTO_INCREMENT=27 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_subject_marks_log`
--

LOCK TABLES `tbl_subject_marks_log` WRITE;
/*!40000 ALTER TABLE `tbl_subject_marks_log` DISABLE KEYS */;
INSERT INTO `tbl_subject_marks_log` VALUES (3,66,1,25,13,100,25,14,100,'UPDATE','ADMIN_20261013_101912','admin','66|1|25|14|100|ADMIN_20261013_101912','MvjlKAEmt8tlY5vXnUCTltCwmYiW3Yl9Fr0uhtxwA4VFoao54fJhsulnOY1G/papJxorf9An5x9aflAAj3C+Allt4GvZdtlmcn1a8oOksOi1QtGRFWqvbQMELzKpXyv3Pwi9xoi3v0HnV+TTfCOg8hGLnlmiQ6KqePfSo9MT/Ilz3xE8z8ECo9QPnwCMy0m7KjcU1QAjLXMgtoWF60CcnxbU2yG14CY24mSrY6yOahgEkKS2Zs31NQV3NKpm6vAk9ZitKn2rREZuEVhn4tats2KDeP1y+u5lrVPfB9b7HbVdDl3PlS+0uTJGw2VamCQY71/vuNNmq77ZVcKv50O/Mg==','2026-10-13 10:19:41','admin','2026-10-13 10:19:41'),(12,109,1,NULL,NULL,NULL,50,0,100,'INSERT','ADMIN_20261014_154637','admin','109|1|50|0|100|ADMIN_20261014_154637','lR7KohTCngsdjkfBXbjGoDtUCJWM+NtrO26QmGlRfVkxhsEUKvcXNIRRzKmx7i/mXNuYCZz9m2zME54SQNx12kB7zT9leX+E4Felw5t/JrDv3XkRXO3HMdqx1GtGvuwkqwAz9uDZwnyLQB8dgCdVDA7k7dV1KToPozivwb1W/3b5P2fh6IWPR6Hg/XO6FdVGjwlCcArgHgtg6ZENg5PGP7qdvn3Snj6uOB5DQ+FMXN3Zsdj1OIKK9UgcshPgLi6Qdo+bs8KXknLAuyTah+FYCaRj+SgQvS7trkoPZeIVekL7jRC3Gyzo9q6uTNlwjSCJ9IdOypN6YPpaFdxkNp1stA==','2026-10-14 15:47:15','admin','2026-10-14 15:47:15'),(13,109,2,NULL,NULL,NULL,50,0,100,'INSERT','ADMIN_20261014_154637','admin','109|2|50|0|100|ADMIN_20261014_154637','gbDzWpwtdF0Q48rt0rXaExsAOW9Tqcu0/wEi2LgU5kV6BTwRb6h/RMex5HK9pshWG1yDqA43j9EGrwbDbZd+4JMNtuX5qLwzaKS/ezhqw+DWGQjZRDK8CaT2eGUyyN9FOYCl7VJeictSq4pydMY/EiB0wcKPYuJUKh6nvYaiTFWuN0v7aUAmkrZ8I/IUdChAkMATVub8pSLAtyNbvLuAHr+xpcSKa7fV7MK3YVga3cN5uUTvMxRPPC/oaZrNPBAzwKE1AN2GCj8RaYpPkSMF6pBCc48Yf4PIzNq4WCd2JrJruwh5zA6JvbxfeF83hscuZ8z5WOXfabwolMT2ISEfWw==','2026-10-14 15:47:15','admin','2026-10-14 15:47:15'),(14,109,1,50,0,100,50,30,100,'UPDATE','ADMIN_20261014_154651','admin','109|1|50|30|100|ADMIN_20261014_154651','uB/02vY4505fwgKhgO4JinzFvVy92rHw0eMwR6LDz9Q2qQCyyrkjNtpHuTO5X6mTfGYr4SrjZvnSj6XF5IM4e4+Gs/wHbm/RkNBik+vhldEpQ0Wfvg+0d6ysrxCBLYtmrapnQBGkPP+VYZguflStHrBahHVOtLNT+cCXIpV0Wnz4InjZszjLWkxjbdo8x4kW5twcOoZc/tsC9CqbLZwgMw003gSHe6veZfRUkgEH/4EQ7y5wohAwqzi8fKBUCEwsjw04MhZXnvSfK4Fz41RnMGwfeCEuVtgICIEC92XQSaUxtZKyOJVe+sUoMzbsUTVFdSeAQ5CjYipsJRo7XqFhRA==','2026-10-14 15:47:30','admin','2026-10-14 15:47:30'),(15,109,2,50,0,100,50,20,100,'UPDATE','ADMIN_20261014_154708','admin','109|2|50|20|100|ADMIN_20261014_154708','TAD6uLXaaT+3xgrE2w7FPPSv9+Jtz+rLoVBKolXqgqzvbQ2Rqt6ptUXlke092Z9Uf8qsy/eDP0jjnyAs8/n0pdVC/20Ut444i0PLl99cAzksKhL1lvSKwT+HvAJVs5t6E6MrG2L3nPgReHYAVH18PSv+JauFuWYp2p9qoXxwO3kebqGJRE5p6mpTGbXVXBfmDE7bmjkPZ2TnU7bkz0cGfRpIXEqoWNixtPeBzcSYO00kmyRNn9rJsAL13/v9E34XNlUzUkCPlxT3oY7YDR+gDJubNXVwfIx89h0sQvKCusW4LyOB4sQMps1vLyrstuVse/NN9JGXe9TMYbzsA92efg==','2026-10-14 15:47:46','admin','2026-10-14 15:47:46'),(16,113,1,NULL,NULL,NULL,20,5,100,'INSERT','ADMIN_20261014_154758','admin','113|1|20|5|100|ADMIN_20261014_154758','QharyF9Qwz9iawM4KvE47ZtcySZje5Evx9//FMSAxOgL4QaPFFVYS8McpT/QavAiI0cjaaAVR2Y20bPqdX3UCV7tqs5brMgDEQdL4Idk4q2B+whELm47AWkl7eMeh0ziltC45a0Qt76RZJNngyY2OuW4Ni4N6PwoejFuD6pmZdUtkUJ7Nip6KV8KXIMbjHjW0IxG13pjVsfAWQXZzgej+yrRoJFOREFbJ59YZUo9KxjC9NU2SU62wJCQzcQKVRsjSj0yq93wvmaEDXuYYtFlToU1KqmhhCijRRc9A86eXxLV6ITdrcxNkuUzU+IOJs+iCExCYMGMEVBrWCiE12ydlg==','2026-10-14 15:48:37','admin','2026-10-14 15:48:37'),(17,113,2,NULL,NULL,NULL,80,45,100,'INSERT','ADMIN_20261014_154758','admin','113|2|80|45|100|ADMIN_20261014_154758','b0duyNBkx8LaE0VFx8GVP3y9YN0uSPSY63Qt0KRuvbkWKC+ijEa5ePgvlg9GnAJQXDxCjBURU0g8QIwWAr5R6g+1dfzOb7IgRiu5bhF7TGSrTkjBxAOVZpS4kDvouQGjQuxIQ1tl3AwvE8YmebySx4hN6/OqWGB7MLi/QBfCimUwM3te0ZD+74KXCCu70UkRKOjF2pCE4VAhsid4c+uXvIRP6gDA/cvPf5NcI4QVEa5TfOrqWjCNdMj/5G9F8jnKJuwp09nTlDiqZvi8T9plPDtYM5TOxeggQL8j/ufWvuWe5Skn+JgyJROHg54+RF3U8Lezi/RSXklWml405NAZTQ==','2026-10-14 15:48:37','admin','2026-10-14 15:48:37'),(18,88,1,NULL,NULL,NULL,50,30,100,'INSERT','ADMIN_20261015_102940','admin','88|1|50|30|100|ADMIN_20261015_102940','VByUbg5+BHa5z4I3lkQ2TnEt18XYpR0N7UGnaJ2XpYhF+jdo9CWowUVjVAzj3uZ2Yt2uGuC8HzZH/tJ3PA48ZEyfsTl0qQIf/RxP+iy5gT8J+oNUBFa0wzfWVKfWiMdJPSV/zLu55vPL4CQFOA0fu52lmZd6RyGU6b+aJ4dtH2vnBXRc8wSWnfJOetBaGAi1TlJSq4FGdAhIgurERvsUBdQMjpftJmP84aZkVzj3HAQTi+Uj1UY/rs8DJLj6dqyGnozk8pygewe5t2wdeX6yNkdXpTbktBZUXEUHVgh5mkQx11R7UGaxCdVKShUxQDnw2HiExy32L5StcrHXM33GSg==','2026-10-15 10:30:19','admin','2026-10-15 10:30:19'),(19,88,2,NULL,NULL,NULL,50,30,100,'INSERT','ADMIN_20261015_102940','admin','88|2|50|30|100|ADMIN_20261015_102940','W/NRkaf8RStODYA6qlQWt6SIeGTIyHBYA8nrZEhd0waH3Pdus8Hzq1KR1JGXQ4mx5NavYvn8dLljldK57TaHvXPMBM0izKVGzBxXNweuurH7TCwMKcz4UzvQ1/OscTwwALbCmr6ZlMtopXUzrXfYjk46rQPc67weZ47lDxALIa6FIsAmt4eU9zvMFChr5G8kj/fEj10e3UquIeh9ngE6ggaLG90c9Z3IDUXjAkE4LmQBe3W7L4rHjXVEdFxjG4Q4UOntv1kUue9b2oggul1fXrctDrtdEdkTEjEfsZ7rz1l1lzKcfc6D4U6MQMktDJ1+bipCWYbHUaG4BJZsGAKUSQ==','2026-10-15 10:30:19','admin','2026-10-15 10:30:19'),(20,56,1,NULL,NULL,NULL,50,30,100,'INSERT','ADMIN_20261015_103008','admin','56|1|50|30|100|ADMIN_20261015_103008','BZgcbSTPO926MmoZGN9pC42ezyFqVEB7my77gG+EqAb0JX1cI4g9Qde/IUZdXgvJuy6iDLnyK7X101ZHYKaYrhGwXfSssJUDeLSFrqjW8MYymDEREp5OoufLU/3CvoXk8FzgGOQqHSwvAtaeZ+lG9PvdmU3lPkKgCxECOvNXgiqAKUbiSZL/IwAsdb/6Z8+ZIE/6LpfiDa0h+bY9u4qWK9nAmUoAVHJhKJgnWQOW8KBGNWgKZ8FYsbedugkxd7Q3bepdBs/y2Co/d0eR6YzO97Qi1/WSjNvYLw5OXPFFo3F6jN5NBars/egifXL658pJbrr2Mc7/IpJ7agZzalJRJA==','2026-10-15 10:30:46','admin','2026-10-15 10:30:46'),(21,56,2,NULL,NULL,NULL,50,30,100,'INSERT','ADMIN_20261015_103008','admin','56|2|50|30|100|ADMIN_20261015_103008','AJqBrpeqkp+SZvY8geBRU3HGTDb72/MZa6EHLd94NpiXd2wzgJwUHeYc053rtzOipG+2K9k4ANlV6gkgaWnHiBpvojIwZrdFalhJwZPvK3s52g+tLWKWX/eNNxQghmNc4hkrhWHkhqPoLXuvp8RMBAy00oHoZiEl83QKOLuFYdtj8pKE2p0/N6+wiMHQkka9ms5O3xVfk6/1gqiM38KJf68AUBqz1YcCIE5yebqu5tpdYIPE7/ON9ZYqIG3XPszfv72vRsykLvxj3+XPq6kCW7a/rMreafnPZoOM4yZ1hwgUcM4JqXcWGRMvR7MYmfiUQSyja/omn1RcjXMcCqqADQ==','2026-10-15 10:30:47','admin','2026-10-15 10:30:47'),(24,116,1,NULL,NULL,NULL,56,43,56,'INSERT','ADMIN_20261105_130123','admin','116|1|56|43|56|ADMIN_20261105_130123','2nD/OCMI2/A7emcUTVn1jPhe8BEMHtJA3pOiF5uohRx352LgJS2sGyTNQ+wnYO9yvLGXCv91DVF05kXCCl+m0oP+G1ZdnjNTsh/USIBLbNFf54G6CvnLi1z2tnOmN8HRSwInn5f+or0spXQFx3G0AlpyZqdOBhvG7KcSnZnlaFK8vUthIkJX8paXVG+8zBqxID1FVhAWfhujurXrPYZgyEhyZiq+RTCFmpu+JcjzCiafpTn59EhjPl60CiRRVNy+LC5OEJccW7q90mNuP2EikIk3BgUYOMQ8fC1bg1Qiet613X2lnnAoLkU4yGsiusIR5JHIyskcHYiYFDwlOSVarA==','2026-11-05 13:01:26','admin','2026-11-05 13:01:26'),(25,117,1,NULL,NULL,NULL,566,66,632,'INSERT','ADMIN_20261105_145638','admin','117|1|566|66|632|ADMIN_20261105_145638','n/gG+/Y53P4q0GhxrCChrrMmgRneRodQSMJzxBSXQcrgj0VGcXEhfwhas32XscuzAJgQ6M/aUK2QSOClWl7yKTjQMpdZayzyENONBPeWXm/jZJ8QnW5q58sS+yf3V13n5OGV7JKKTt2foUb5e0lNzVO+KmvI0wT6J72SBWm6QB9+awn0FAQMB7Zh/XbwQPYCJrfLkwVegiuO0BTU9q1X77C4NbJs2NQF3nKDBrMhyyBrIBQvlZCq7XoV/n3ocn+rh0luGOg4Zvh5Y7pbHIr6KIHzGpLff4wfHUBJWnrVYs0XxaARToosr6oyP2hET2D05KNRcb+p058UW9wgNMh0Hw==','2026-11-05 14:56:40','admin','2026-11-05 14:56:40'),(26,117,2,NULL,NULL,NULL,66,66,632,'INSERT','ADMIN_20261105_145638','admin','117|2|66|66|632|ADMIN_20261105_145638','AZ3ZcO0Zv1Nbntm6FtnpSHL7CYY7yejIGxinz10NDlDL0Tcu0y7DtpQPtc8nGMDvoAYd+Nd8MOnw+LuKm/1g4YnddEYrA3cAMyhGJ/Vv01ilevbcarcur6Ukr+hS5Z1BEj3f8McVaNpwk75TBZJ9bbaEFHxBvpy7LxEFDlfTxeUu8S1gH/b8j0RNQdoFSw4sX+FL/tJ3gJxmYFcUCgtb3B1VTMGfCmINoEqYShOCS3n4Og+5aNMnhWBHSPyrwtvT7r8o4bkEK8nzgPCBRn9j/QSd4c6vqjW/NSNmdDxYb0Xmz5mjlXpTTw0BW7CCTTQ5R4HoP1oDSZGy7Q+OJe18tw==','2026-11-05 14:56:40','admin','2026-11-05 14:56:40');
/*!40000 ALTER TABLE `tbl_subject_marks_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_subject_master`
--

DROP TABLE IF EXISTS `tbl_subject_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_subject_master` (
  `subject_id` int NOT NULL,
  `subject_desc` varchar(200) DEFAULT NULL,
  `bome_status` int DEFAULT NULL,
  `boen_status` int DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `updated_by` varchar(50) DEFAULT NULL,
  `updated_date` datetime DEFAULT NULL,
  `status_` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`subject_id`),
  CONSTRAINT `tbl_subject_master_chk_1` CHECK ((`subject_id` between 0 and 9999)),
  CONSTRAINT `tbl_subject_master_chk_2` CHECK ((`bome_status` between 0 and 9)),
  CONSTRAINT `tbl_subject_master_chk_3` CHECK ((`boen_status` between 0 and 9))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_subject_master`
--

LOCK TABLES `tbl_subject_master` WRITE;
/*!40000 ALTER TABLE `tbl_subject_master` DISABLE KEYS */;
INSERT INTO `tbl_subject_master` VALUES (1,'ANATOMY & PHYSIOLOGY',1,1,'system','2026-06-18 00:36:20','admin','2026-08-06 15:09:55',1),(2,'COMMUNITY HEALTH',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(3,'PATHOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(4,'MICROBIOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(5,'BIOCHEMISTRY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(6,'Pr-I PATHOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(7,'Pr-II MICROBIOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(8,'Pr-III BIOCHEMISTRY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(9,'PRACTICAL',1,1,'system','2026-06-18 00:36:20','admin','2026-08-07 13:24:07',1),(10,'BASIC SCIENCES, OPTICS & REFRACTION',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(11,'EYE DISEASES AND INVESTIGATIONS',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(12,'COMMUNITY OPHTHALMOLOGY & COMMON EYE DISEASES',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(13,'OPERATION THEATRE OFFICE PROCEDURES & OPTICS',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(14,'OCULAR ANATOMY, PHYSIO, PHARM, MICRO, BIO & PATH.',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(15,'PHYSICAL GEOMATRIC, VISUAL OPTICS & BASIC OPTOMETRIC INSTRUMENTS',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(16,'OCULAR DISEASES, OPT.INST.& COMMUNITY OPHTHALMOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(17,'OPTOMETRIC OPTICS CONTACT LENSES & LOW VISION AIDS',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(18,'AYURVEDA ADISTHANA SIDHANTHA',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(19,'SHAREERA VINJANA',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(20,'DRAVYA – OUSHAHA VINJANA',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(21,'SWASTHA VRITHA & YOGA',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(22,'PANCHAKARMA VIDHIKAL',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(23,'KERALEEYA VISHESHA VIDHIKAL',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(24,'KRIYA KRAMAM (IN SHALYA, SHALKYA, PRASOOTHI)',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(25,'Pr-I PANCHAKARMA VIDHIKAL',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(26,'Pr-II KERALEEYA VISHESHA VIDHIKAL',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(27,'Pr-III KRIYA KRAMAM (IN SHALYA, SHALKYA, PRASOOTHI)',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(28,'HUMAN ANATOMY & HUMAN PHYSIOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(29,'APPLIED BIOCHEMISTRY & APPLIED PHARMACOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(30,'APPLIED MICROBIOLOGY & APPLIED PATHOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(31,'DIALYSIS TECHNOLOGY-I',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(32,'DIALYSIS TECHNOLOGY-II',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(33,'Pr-DIALYSIS TECHNOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(34,'ANATOMY, PHYSIOLOGY & HISTOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(35,'PHARMACALOGY, PATHOLOGY & MICROBIOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(36,'FOOD NUTRITION & RADIOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(37,'PR-I ANATOMY, PHYSIOLOGY & HISTOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(38,'PR-II PHARMACOLOGY, PATHOLOGY & MICROBIOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(39,'PR-III FOOD NUTRITION & RADIOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(40,'DENTAL HYGIENE & ORAL PROPHYLAXIS',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(41,'DENTAL HEALTH EDU, COMM / P.H. DENTISTRY. PREVENTIVE DENT',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(42,'DENTAL MATERIALS, DENT ETHICS JURISPRUDENCE, ORIENT. IN DENT',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(43,'PR-I DENTAL HYGIENE & ORAL PROPHYLAXIS',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(44,'PR-II DENTAL HEALTH EDU, COMM/P.H. DENTISTRY. PREVENTIVE DENT',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(45,'PR-III DENT MATERIALS, DENT ETHICS JURISPRUDENCE, ORIENT. IN DENT',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(46,'APPLIED PHYSICS, CHEMISTRY & MECHANICS',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(47,'DENTAL MECHANICS',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(48,'APPLIED ORAL ANATOMY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(49,'PR-I DENTAL MECHANICS',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(50,'PR-II APPLIED ORAL ANATOMY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(51,'DENTAL MECHANICS (FINAL)',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(52,'DENTAL MATERIALS & METALLURGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(53,'BASIC KNOWLEDGE OF COMPUTER & MEDICAL RECORDS MGT',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(54,'PR-DENTAL MECHANICS (FINAL)',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(55,'BASIC RADIOGRAPHIC TECH IMAGE PROCESSING TECH',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(56,'GENERAL PHYSICS & RADIOGRAPHIC PHYSICS',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(57,'SPECIAL RADIOGRAPHIC PROCEDURES',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(58,'RADIATION DETECTION & RADIATION PROTECTION',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(59,'CT, MRI, ULTRASOUND MODERN & ADVANCED IMAGING TECHNIQUES',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(60,'Pr-GENERAL, SPECIAL & ADVANCED RADIOGRAPHIC TECHNIQUES',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(61,'CARDIAC CARE TECHNOLOGY-I',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(62,'CARDIAC CARE TECHNOLOGY-II',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(63,'Pr-CARDIAC CARE TECHNOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(64,'OPERATION THEATRE EQUIPMENT & TECHNIQUES',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(65,'PRINCIPLES PROCEDURE OF STERILIZATION & ANAESTHESIA THEATRE',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(66,'BASIC INTENSIVE CARE TECHNIQUES IN OPERATION THEATRE',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(67,'MEDICINE AND MEDICAL ETHICS',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(68,'Pr-CSSD PROCEDURE TECHNIQUES PRACTICAL & CLINICAL EDUCATION',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(69,'PHARMACEUTICS',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(70,'PHARMACEUTICAL CHEMISTRY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(71,'PHARMACOGNOSY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(72,'HUMAN ANATOMY & PHYSIOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(73,'SOCIAL PHARMACY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(74,'PR-I PHARMACEUTICS',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(75,'PR-II PHARMACEUTICAL CHEMISTRY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(76,'PR-III PHARMACOGNOSY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(77,'PR-IV HUMAN ANATOMY & PHYSIOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(78,'PR-V SOCIAL PHARMACY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(79,'PHARMACOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(80,'COMMUNITY PHARMACY & MANAGEMENT',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(81,'BIOCHEMISTRY & CLINICAL PATHOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(82,'PHARMACOTHERAPEUTICS',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(83,'HOSPITAL & CLINICAL PHARMACY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(84,'PHARMACY LAW & ETHICS',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(85,'PR-I PHARMACOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(86,'PR-II COMMUNITY PHARMACY & MANAGEMENT',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(87,'PR-III BIOCHEMISTRY & CLINICAL PATHOLOGY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(88,'PR-IV PHARMACOTHERAPEUTICS',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(89,'PR-V HOSPITAL & CLINICAL PHARMACY',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(90,'CLINICAL THEATRE IN THE MORNING AND PRINCIPLES OF ANAESTHESIA-I',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(91,'PRINCIPLES OF ANAESTHESIA-II',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(92,'PRINCIPLES OF STERILIZATION & ANAESTHESIA TECH',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(93,'PRE-ANAESTHETIC TECHNIQUES & CLINICAL EDUCATION',1,1,'system','2026-06-18 00:36:20',NULL,NULL,1),(95,'Biology',1,0,'admin','2026-06-25 02:06:59',NULL,NULL,1),(97,'BIOLOGICAL SCIENCES',1,0,'admin','2026-09-01 10:51:33',NULL,NULL,1),(98,'PR-NURSING FOUNDATION',1,0,'admin','2026-09-01 11:09:55',NULL,NULL,1),(99,'BIOSCIENCE',1,0,'admin','2026-09-01 11:32:54',NULL,NULL,1),(100,'BEHAVIOURAL SCEINCES',1,0,'admin','2026-09-01 11:36:05',NULL,NULL,1),(101,'BEHAVIOURAL SCIENCES',1,0,'admin','2026-09-01 11:36:53',NULL,NULL,1),(102,'NURSING FOUNDATION',0,1,'system','2026-10-08 12:05:08',NULL,NULL,1),(103,'COMMUNITY HEALTH NURSING - I',0,1,'system','2026-10-08 12:05:08',NULL,NULL,1),(104,'MEDICAL SURGICAL NURSING - I',0,1,'system','2026-10-08 12:05:08',NULL,NULL,1),(105,'MEDICAL SURGICAL NURSING - II',0,1,'system','2026-10-08 12:05:08',NULL,NULL,1),(106,'MENTAL HEALTH NURSING',0,1,'system','2026-10-08 12:05:08',NULL,NULL,1),(107,'PEDIATRIC NURSING',1,1,'system','2026-10-08 12:05:08',NULL,NULL,1),(108,'MIDWIFERY & GYNECOLOGICAL NURSING',0,1,'system','2026-10-08 12:05:08',NULL,NULL,1),(109,'COMMUNITY HEALTH NURSING - II',0,1,'system','2026-10-08 12:05:08',NULL,NULL,1),(110,'COMMUNITY HEALTH NURSING',0,1,'system','2026-10-08 12:05:08',NULL,NULL,1),(111,'HEALTH PROMOTION',0,1,'system','2026-10-08 12:05:08',NULL,NULL,1),(112,'PRIMARY HEALTH CARE NURSING',0,1,'system','2026-10-08 12:05:08',NULL,NULL,1),(113,'CHILD HEALTH NURSING',0,1,'system','2026-10-08 12:05:08',NULL,NULL,1),(114,'MIDWIFERY',0,1,'system','2026-10-08 12:05:08',NULL,NULL,1),(115,'HEALTH CENTRE MANAGEMENT',0,1,'system','2026-10-08 12:05:08',NULL,NULL,1),(116,'PAPER-IV',1,0,'system','2026-10-08 12:05:08',NULL,NULL,1),(117,'PAPER-V',1,0,'system','2026-10-08 12:05:08',NULL,NULL,1),(118,'PAPER-VI',1,0,'system','2026-10-08 12:05:08',NULL,NULL,1),(119,'BASIC ECG TECHNOLOGY',1,0,'system','2026-10-08 12:05:08',NULL,NULL,1),(120,'ANATOMY PHYSIOLOGY',0,0,'system','2026-11-05 14:58:16',NULL,NULL,1);
/*!40000 ALTER TABLE `tbl_subject_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_user_keys`
--

DROP TABLE IF EXISTS `tbl_user_keys`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_user_keys` (
  `user_id` varchar(50) NOT NULL,
  `public_key` text NOT NULL,
  `private_key` text NOT NULL,
  `created_date` datetime DEFAULT NULL,
  PRIMARY KEY (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_user_keys`
--

LOCK TABLES `tbl_user_keys` WRITE;
/*!40000 ALTER TABLE `tbl_user_keys` DISABLE KEYS */;
INSERT INTO `tbl_user_keys` VALUES ('admin','-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA4NSZQXhU5K6MH8XJOyRQ\nUGD9OI85oYCE2+uNq+B3tz0LpDapOeR6dztzYjjYv9C6O6Ba7m7JR4TZHG9BALyv\nmhkF5ZkQoxiIeEWcK1Y3B4dVh2U85HWOCAJu8BYnNilERAaC5k0zeueiav1Dr4kb\nEXnMQFoisRFwe+CsLaqJ/9QP+exeQlXP2OCC0uWdrL2LPFbDzFaZFqK2TBrpXbjU\n15ARO03Uxr0AneIUjXsbm3pRq1a3YhI4v/3RyRy8WjzNoB6wMXUZF90LSgKY0RaK\nCOMKKi5Mz2jJrEGdEvMaQs/T3IhJwq0jid3mJsWY82DgJEInRc+7BPXDSd7CfTi6\nAQIDAQAB\n-----END PUBLIC KEY-----\n','-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQDg1JlBeFTkrowf\nxck7JFBQYP04jzmhgITb642r4He3PQukNqk55Hp3O3NiONi/0Lo7oFrubslHhNkc\nb0EAvK+aGQXlmRCjGIh4RZwrVjcHh1WHZTzkdY4IAm7wFic2KUREBoLmTTN656Jq\n/UOviRsRecxAWiKxEXB74Kwtqon/1A/57F5CVc/Y4ILS5Z2svYs8VsPMVpkWorZM\nGulduNTXkBE7TdTGvQCd4hSNexubelGrVrdiEji//dHJHLxaPM2gHrAxdRkX3QtK\nApjRFooI4woqLkzPaMmsQZ0S8xpCz9PciEnCrSOJ3eYmxZjzYOAkQidFz7sE9cNJ\n3sJ9OLoBAgMBAAECggEABZQ49lcwUhljuEEd8HYC+S+i8PWa4j9QbK2gbxirl9Qv\ntwQ1OE7LXCyRPSl4dXAOQv8EaqC8pWXuRkabeBN2jw4aZ5tf/pAUCNn/WVLzHCB3\nVpwEQg4Jt3ip/JKsJ+unukFoG6NkSOM5FEsTFCbEkW8yipFCBZ9PaX+Gfj6aXIsA\nbwiOtChn2Ej57Afrv1HogpHFhUuW/bYMe+HLgbuJlpOx3rbb+xSBr///6ULxoEdo\njrm7t6h+EMiMT6zgzKdikmYS1WvADZ03VuuQdIvKXu5zyULH+g2WfhyTdqm0Ox0e\nLt0fKzwK2XDibwcVrbLPtv3FSyDbMCoykE+/omKbwQKBgQDzwMBBW7DgmTU4vPoT\nfrna8XiU2LQU553rqWahl4XDAXIBuxGIldogcmdLqTj2J68HEsunIZFIr+fKSK+I\n8W7/WdOdDlktenPHYJjJ/aJNEka0GvtjBD80T3+Yf6xdLfqjIVh24Nrp4495w6fe\nko5yn++ODJEwO0Yji14Sl1qEsQKBgQDsIHWM1IYotyM/iZtzAGDT6WHZTl5ZUZrb\nuesyeqvqbLinG7A+gVQYZ/omPQZ2pQVdYtuDQy+ixE+hEQYiwemX/+ehDL4ai+9Q\nP2Daz8t138YOju620QQcZSEqMyWKTbk9zLrvrDoHW38LtRacnwDhK8cU+DUWLXeg\nSy9FgIgeUQKBgE2DqV/fcbMq5YLijcAvV5kpmwfylenj8hNkLpAKqG3oAsJMI/pE\ndTZGS1UDPmsBGabtMjg284Wi8togHTo2VO79OM9EJdXRkAoCTPRHJRrPSg6yWekW\nC6dt9IyhZUXIfmDsFL7RKKyiQhkdwD+GaahH9h09H9qvrtFU25ib6xwxAoGBAJiP\nVEO8YD3YLY70spn36ZehF1ZWmwDsh7hlg/+mYILi4d8eNZ384z+tlmK0VQO9FR1E\nLP2/H/zzB1vSavtz/B/3+EkGuaDfPqzDdimJzjQHc6ieUr+NhjFuaaIhT6TvGLtE\nFpeZ2Bg+1nPS+ZwR43iYV1VGFM6Sa9MGILGwHMIxAoGAEAjidUu6Q6boaN6D2m4S\nmNvVi34ZCNX+eUevMN4drpZayazDI1qlIMJQCgCtkwUpjJ5XLublUthYIs2sTrBf\nGB1wn9VIDSx5WMXd1QnTzwgpaFtXnCSHzDzgAvukuzB0pttmHjXLzUCRkYdJQrwD\nPV15igBBSnie9bFI+CJ+uRQ=\n-----END PRIVATE KEY-----\n','2026-10-12 13:04:44');
/*!40000 ALTER TABLE `tbl_user_keys` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_year_id`
--

DROP TABLE IF EXISTS `tbl_year_id`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_year_id` (
  `year_id` int NOT NULL,
  `year_desc` varchar(100) DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `updated_by` varchar(50) DEFAULT NULL,
  `updated_date` datetime DEFAULT NULL,
  `status_` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`year_id`),
  CONSTRAINT `tbl_year_id_chk_1` CHECK ((`year_id` between 0 and 99))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_year_id`
--

LOCK TABLES `tbl_year_id` WRITE;
/*!40000 ALTER TABLE `tbl_year_id` DISABLE KEYS */;
INSERT INTO `tbl_year_id` VALUES (1,'Year 1','system','2026-08-08 12:17:31',NULL,NULL,1),(2,'Year 2','system','2026-08-08 12:17:31',NULL,NULL,1),(3,'Year 3','system','2026-08-08 12:17:31',NULL,NULL,1),(4,'Year 4','system','2026-08-08 12:17:31',NULL,NULL,1);
/*!40000 ALTER TABLE `tbl_year_id` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_year_master`
--

DROP TABLE IF EXISTS `tbl_year_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_year_master` (
  `year_id` int NOT NULL,
  `year_desc` varchar(100) DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `updated_by` varchar(50) DEFAULT NULL,
  `updated_date` datetime DEFAULT NULL,
  `status_` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`year_id`),
  CONSTRAINT `tbl_year_master_chk_1` CHECK ((`year_id` between 0 and 99))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_year_master`
--

LOCK TABLES `tbl_year_master` WRITE;
/*!40000 ALTER TABLE `tbl_year_master` DISABLE KEYS */;
INSERT INTO `tbl_year_master` VALUES (1,'Year 1','system','2026-06-28 22:25:18',NULL,NULL,1),(2,'Year 2','system','2026-06-28 22:25:18',NULL,NULL,1),(3,'Year 3','system','2026-06-28 22:25:18',NULL,NULL,1),(4,'Year 4','system','2026-06-28 22:25:18',NULL,NULL,1);
/*!40000 ALTER TABLE `tbl_year_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbl_year_ref`
--

DROP TABLE IF EXISTS `tbl_year_ref`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbl_year_ref` (
  `year_ref` int NOT NULL,
  `year_ref_desc` varchar(100) DEFAULT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `created_date` datetime DEFAULT NULL,
  `updated_by` varchar(50) DEFAULT NULL,
  `updated_date` datetime DEFAULT NULL,
  `status_` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`year_ref`),
  CONSTRAINT `tbl_year_ref_chk_1` CHECK ((`year_ref` between 0 and 99))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbl_year_ref`
--

LOCK TABLES `tbl_year_ref` WRITE;
/*!40000 ALTER TABLE `tbl_year_ref` DISABLE KEYS */;
INSERT INTO `tbl_year_ref` VALUES (1,'2010','system','2026-10-08 11:58:31',NULL,NULL,1),(2,'2011','system','2026-10-08 11:58:31',NULL,NULL,1),(3,'2012','system','2026-10-08 11:58:31',NULL,NULL,1),(4,'2013','system','2026-10-08 11:58:31',NULL,NULL,1),(5,'2014','system','2026-10-08 11:58:31',NULL,NULL,1),(6,'2015','system','2026-10-08 11:58:31',NULL,NULL,1),(7,'2016','system','2026-10-08 11:58:31',NULL,NULL,1),(8,'2017','system','2026-10-08 11:58:31',NULL,NULL,1),(9,'2018','system','2026-10-08 11:58:31',NULL,NULL,1),(10,'2019','system','2026-10-08 11:58:31',NULL,NULL,1),(11,'2020','system','2026-10-08 11:58:31',NULL,NULL,1),(12,'2021','system','2026-10-08 11:58:31',NULL,NULL,1),(13,'2022','system','2026-10-08 11:58:31',NULL,NULL,1),(14,'2023','system','2026-10-08 11:58:31',NULL,NULL,1),(15,'2024','system','2026-10-08 11:58:31',NULL,NULL,1),(16,'2025','system','2026-10-08 11:58:31',NULL,NULL,1),(17,'2026','system','2026-10-08 11:58:31',NULL,NULL,1),(18,'2027','system','2026-10-08 11:58:31',NULL,NULL,1),(19,'2028','system','2026-10-08 11:58:31',NULL,NULL,1),(20,'2029','system','2026-10-08 11:58:31',NULL,NULL,1),(21,'2030','system','2026-10-08 11:58:31',NULL,NULL,1),(22,'2031','system','2026-10-08 11:58:31',NULL,NULL,1),(23,'2032','system','2026-10-08 11:58:31',NULL,NULL,1),(24,'2033','system','2026-10-08 11:58:31',NULL,NULL,1),(25,'2034','system','2026-10-08 11:58:31',NULL,NULL,1),(26,'2035','system','2026-10-08 11:58:31',NULL,NULL,1);
/*!40000 ALTER TABLE `tbl_year_ref` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(50) NOT NULL,
  `inst_id` int DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL,
  `department` varchar(100) DEFAULT NULL,
  `created_by` varchar(100) DEFAULT NULL,
  `role` varchar(50) NOT NULL DEFAULT 'user',
  `permissions_json` text,
  `must_change_password` tinyint(1) NOT NULL DEFAULT '0',
  `institution_role` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`),
  KEY `fk_users_inst` (`inst_id`),
  CONSTRAINT `fk_users_inst` FOREIGN KEY (`inst_id`) REFERENCES `tbl_inst_master` (`inst_id`)
) ENGINE=InnoDB AUTO_INCREMENT=91 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'superadmin',NULL,'scrypt:32768:8:1$l7hiKYmG9OV6QJer$2db3e8edffb1f729ab43c6a7cfc1475b3b9fc43906d87b831e371c74b9898cdd8f219fdc9a9fb8d800840ab039fda16cc8d853ba2e9e8eb5012bedadee475378',NULL,'system','Super Admin',NULL,0,NULL),(2,'admin',NULL,'scrypt:32768:8:1$ZEaDgd4R1ejhpaIJ$464017c5331282a2b3ef3aba4e89c1d924dfaeeb57ff2f255c65838f4f3ae6494f22e0a272733afa60738f2e2b13b17b8c506087de682da5979bbee55d47a0c4','admin','superadmin','department-admin',NULL,0,NULL),(27,'Creator_M32',32,'scrypt:32768:8:1$MSr71ozEpnhuqsea$e68c2d05aaed2dba2b96a4c3db25c9710a138fc10a10337ccf8f0fc8f2dc2c17b70633e64560f2fee5edb9f4c26fc35a5a01835ee3ffbea184749fe6c8bf55b4',NULL,'admin','Institution',NULL,0,'Creator'),(28,'Approver_M32',32,'scrypt:32768:8:1$ZEaDgd4R1ejhpaIJ$464017c5331282a2b3ef3aba4e89c1d924dfaeeb57ff2f255c65838f4f3ae6494f22e0a272733afa60738f2e2b13b17b8c506087de682da5979bbee55d47a0c4',NULL,'admin','Institution',NULL,0,'Approver'),(35,'Creator_VMSC36',36,'scrypt:32768:8:1$Fhl1xhLRg1kk4ZLj$7cb5acc93bffeac3f445f86491769bf4fe4f8abd0a7861349a6781f89a057db8d5ca8c73c8d03517095430422c243969b2a2a7175f40f76e6d13069cdd5aeb16',NULL,'admin','Institution',NULL,1,'Creator'),(36,'Approver_VMSC36',36,'scrypt:32768:8:1$LcMkOZNMIsKrDuSj$d99f52241ddc0576aa8581727dc382c62b0b6e769ba78b65f6bf289e536c3bf56d42fd61c8d0254fce6208ad5b308ed9474be1c3ba709dc1682da4ea4c62f9ad',NULL,'admin','Institution',NULL,1,'Approver'),(37,'Creator_VMSC37',37,'scrypt:32768:8:1$9XXM43MBu4z2Wvr0$721f31e45b74865131b029ab24442b98f0c850f9b2330db9ce42207063609cabdbaf21ed1a21877ce8454b55c32abb25a7d0b547f7e5d4f985693a68c718bc92',NULL,'admin','Institution',NULL,1,'Creator'),(38,'Approver_VMSC37',37,'scrypt:32768:8:1$PDBHlAvf3AqS4ui0$330c0160fd828870920268f498b20a56231669a5555eaa7077d9ed687c24d753673fa1a6afc8f7c2e84d6ee4539f07290f261297ad266ff3c510b65b72376dff',NULL,'admin','Institution',NULL,1,'Approver'),(39,'Creator_VMSC38',38,'scrypt:32768:8:1$IgRPSUB8KVpizs9e$9a62b7d3719fa5e18c6e3980d23fdc7fb2528adae2b4bdd6b0f67b65fc8f4b527f44b20faef180450aef97340d5247f8601514c4ed2677e851c1f7171dc36b81',NULL,'admin','Institution',NULL,1,'Creator'),(40,'Approver_VMSC38',38,'scrypt:32768:8:1$GD6vG1XRQQHdOs77$b4f4890ef92fb39c00f913125b4608fcf11c0f43cbb3e3793fd0d6ccc5da40a47bcc9cb424bdbe3605e0a103c4db11e6b64c3053271ee227492c48f0ffaae383',NULL,'admin','Institution',NULL,1,'Approver'),(43,'Creator_ICON40',40,'scrypt:32768:8:1$P2u3ln9rr1IdKsHh$8fb46fce9703352f5fea09a8117227353371b472bf9eb97276b2ab687cf8b6725ca0ac48aa7aac7848f5e30c38bf629df43d32dc043d898c896d5e32128a2e3b',NULL,'admin','Institution',NULL,1,'Creator'),(44,'Approver_ICON40',40,'scrypt:32768:8:1$sAksz9QGnsLufmMD$263550153cd22020623cf856ba3d68553d8332ab2e5a006c253fe26fc1ee51cc59e9b19cf1e53c0819de0099326b61c5d3d714dc63a8dc240b15219b5fdb0fea',NULL,'admin','Institution',NULL,1,'Approver'),(45,'Creator_CONE41',41,'scrypt:32768:8:1$6NVQgxsYSOBmXrf8$7617b14f8bccbfb3fc9937df3626e60aca7c669ee9ba6cd941ac3253f36421feda846fda6b2be311ef7f6aa622eadba835b7ada2c6a736ef8186719d39ab76ce',NULL,'admin','Institution',NULL,1,'Creator'),(46,'Approver_CONE41',41,'scrypt:32768:8:1$E2T5clgShZ92ytjd$7dc055f5e71e65e84fe513eb15512bebe5646a440177544a97cc1c4e5dbb5256564f2d7d7b4791f63e3a5adf9fec498010c6b8f5a53bc0ff26f3fba0c7c1ba78',NULL,'admin','Institution',NULL,1,'Approver'),(47,'Creator_MTPG42',42,'scrypt:32768:8:1$j1TriUMWc69kth0s$6b391facd383ad06c14083257ede20b2199af2031c34ba9698a2e7599669fbd612347a785cb559e2b4d104c925031f1dedd20d9408b8e8c124696d29cb8cac71',NULL,'admin','Institution',NULL,1,'Creator'),(48,'Approver_MTPG42',42,'scrypt:32768:8:1$MdAelKqhUoF8edBr$0ff94fa3e2d6bec862b843245b6387f928dd9757d271d120b88d89d991d1ebad3cdefb2c278dc6ed22fd55efaa970cad264fbc4df1e288278951971b2cd9b4f0',NULL,'admin','Institution',NULL,1,'Approver'),(53,'Creator_MTPG45',45,'scrypt:32768:8:1$MmK26tKhaWBiAJ2Q$9240dc6c01f848fa96e66dca52c9b622a220a6d32543c6416d7eb540de420cd8d760918d15a37b3c1b905df36cb51b3d4616514cc7788cce645016f7e0ce2476',NULL,'admin','Institution',NULL,1,'Creator'),(54,'Approver_MTPG45',45,'scrypt:32768:8:1$SnvQRs8jDTHFfgMy$5b2b1715fcd78fa9dd6657500e7a4f58883eb34f172d9170674278c7b73c4410241d32b5bc342f8e15a3adc87b916ddf61f5b85e6f7347196373678305d9923c',NULL,'admin','Institution',NULL,1,'Approver'),(55,'Creator_MTPG46',46,'scrypt:32768:8:1$htuPQpOHK56bjl7d$abede3cf76de7626998d1a42756519d56c3f921ba9e96ae2c204fbebed598fa5d08257e5e32a30ac4b6d25ae2ed230035d0769ea2704d65c8ee3deee832c9e30',NULL,'admin','Institution',NULL,1,'Creator'),(56,'Approver_MTPG46',46,'scrypt:32768:8:1$vPzC2wXGwYbgFtLZ$932915687bbba6858d7b2432147c60869d3191306c8c935395fb80922940bb7d2366c77271264a7bdbb9de820522b240960c2407f385522b795577e13bf8806c',NULL,'admin','Institution',NULL,1,'Approver'),(57,'Creator_IIOH47',47,'scrypt:32768:8:1$VlxAQIs0MIu9k8mJ$6b4f99dcfe66de7c2799493ac505d6ae6f44fb6f433e969266eef0249f0ff253c537055ac8addcb7012ee2a4a234fda4e75a28dcf43fedf02b98f16fc9f87573',NULL,'admin','Institution',NULL,1,'Creator'),(58,'Approver_IIOH47',47,'scrypt:32768:8:1$MK4O4aWYEyps3oih$eae0626db937fec0a87c9797dba98edd41aa04d910945dc2ce446cba5e11c69abdce9c552c75b988c906a0ca04db37660a781e5523e87aa376912904a3fbe677',NULL,'admin','Institution',NULL,1,'Approver'),(59,'Creator_AACC48',48,'scrypt:32768:8:1$EIYyEDT0tZEuX9FQ$f852e4a3d6d9b25387ae524bdc5f227aa0fefe60d7e1f348ed2f1d056fdf930da1cde1ebb8c7c9a2871d47f9b3eeab853b33a9da821fe414913a3415f0801a4d',NULL,'admin','Institution',NULL,1,'Creator'),(60,'Approver_AACC48',48,'scrypt:32768:8:1$vA331hrCVzTbOpu8$d6a0404a5f9458256e5e40167b4e34c17c1ff305cf414002c135e83096276c89c8aceb397ae86798657b4bf1b43071dbadec43966a268858fabcaedf194ae23b',NULL,'admin','Institution',NULL,1,'Approver'),(77,'Creator_TC49',49,'scrypt:32768:8:1$HFOPZi9IJ1KmNU4l$dc2588cb56ad748d186df608ff3e6e4e540c35a5b335be2203b513d48aa798c540762cd0af9b7a877225529fc8c2471d6524f2284d4c308c9755e3acfd8e6e26',NULL,'admin','Institution',NULL,0,'Creator'),(78,'Approver_TC49',49,'scrypt:32768:8:1$RtJimesq7sSTcSfH$b35642ad372a90e253db94284af2789729c38d0083e3be6766e2b7b5034a8dae7c6258a72e26bbe44acc0c8c99262954a61f4e81bcd389b3d2b97dbde4de6352',NULL,'admin','Institution',NULL,0,'Approver');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-13 11:05:52
