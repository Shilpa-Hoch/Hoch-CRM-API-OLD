const AWS = require("aws-sdk");

// Initialize S3 client
const s3 = new AWS.S3();

module.exports.moveFileInS3 = async (bucketName, sourceKey, destinationKey) => {
  try {
    // Step 1: Copy the file to the new location
    await s3
      .copyObject({
        Bucket: bucketName,
        CopySource: `${bucketName}/${sourceKey}`,
        Key: destinationKey,
      })
      .promise();

    console.log(`File copied from ${sourceKey} to ${destinationKey}`);

    // Step 2: Delete the original file
    await s3
      .deleteObject({
        Bucket: bucketName,
        Key: sourceKey,
      })
      .promise();

    console.log(`Original file deleted from ${sourceKey}`);
  } catch (error) {
    console.error("Error moving file:", error);
    throw error;
  }
};

// Usage
const bucketName = "your-bucket-name";
const sourceKey = "source-folder/file.txt";
const destinationKey = "destination-folder/file.txt";

moveFileInS3(bucketName, sourceKey, destinationKey)
  .then(() => console.log("File moved successfully"))
  .catch((error) => console.error("Failed to move file:", error));
