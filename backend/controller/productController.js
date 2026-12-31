
const fs = require("fs/promises");
const Product = require("../model/Product");
const cloudinary = require("../config/cloudinary");

// Remove temporary image from local uploads folder.
const removeTemporaryFile = async (filePath) => {
  if (!filePath) return;

  try {
    await fs.unlink(filePath);
  } catch (error) {
    console.error("Temporary upload cleanup failed:", error.message);
  }
};

// Delete an image from Cloudinary.
const deleteCloudinaryImage = async (publicId) => {
  if (!publicId) return;

  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
    });

    if (result.result !== "ok" && result.result !== "not found") {
      console.error("Cloudinary image deletion result:", result);
    }

    return result;
  } catch (error) {
    console.error("Cloudinary deletion failed:", error.message);
    return null;
  }
};

// Validate product details.
const validateProduct = ({
  name,
  description,
  price,
  category,
  stock,
}) => {
  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof description !== "string" ||
    !description.trim() ||
    typeof category !== "string" ||
    !category.trim()
  ) {
    return "Name, description and category are required.";
  }

  if (
    price === undefined ||
    price === "" ||
    !Number.isFinite(Number(price)) ||
    Number(price) < 0
  ) {
    return "Enter a valid product price.";
  }

  if (
    stock !== undefined &&
    (!Number.isInteger(Number(stock)) || Number(stock) < 0)
  ) {
    return "Stock must be a non-negative whole number.";
  }

  return null;
};

// PUBLIC: GET ALL PRODUCTS
const getProducts = async (req, res) => {
  try {
    const products = await Product.find({}).sort({ createdAt: -1 });

    return res.status(200).json(products);
  } catch (error) {
    console.error("Get products error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch products.",
    });
  }
};

// PUBLIC: GET SINGLE PRODUCT
const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    return res.status(200).json(product);
  } catch (error) {
    return res.status(400).json({
      message: "Invalid product ID.",
    });
  }
};

// ADMIN: CREATE PRODUCT
const createProduct = async (req, res) => {
  let uploadedPublicId = null;

  try {
    const validationError = validateProduct(req.body);

    if (validationError) {
      return res.status(400).json({
        message: validationError,
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Please upload a product image.",
      });
    }

    const result = await cloudinary.uploader.upload(req.file.path, {
      folder: "shoppy/products",
      resource_type: "image",
    });

    uploadedPublicId = result.public_id;

    const product = await Product.create({
      name: req.body.name.trim(),
      description: req.body.description.trim(),
      price: Number(req.body.price),
      category: req.body.category.trim(),
      stock: req.body.stock === undefined
        ? 0
        : Number(req.body.stock),

      imageUrl: result.secure_url,
      imagePublicId: result.public_id,
    });

    // Database save succeeded. Do not clean up this Cloudinary image.
    uploadedPublicId = null;

    return res.status(201).json({
      message: "Product created successfully.",
      product,
    });
  } catch (error) {
    console.error("Create product error:", error.message);

    // If database creation failed, remove the unused uploaded image.
    if (uploadedPublicId) {
      await deleteCloudinaryImage(uploadedPublicId);
    }

    return res.status(400).json({
      message: error.message || "Unable to create product.",
    });
  } finally {
    await removeTemporaryFile(req.file?.path);
  }
};

// ADMIN: UPDATE PRODUCT
const updateProduct = async (req, res) => {
  let uploadedPublicId = null;

  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    const updatedData = {
      name: req.body.name ?? product.name,
      description: req.body.description ?? product.description,
      price: req.body.price ?? product.price,
      category: req.body.category ?? product.category,
      stock: req.body.stock ?? product.stock,
    };

    const validationError = validateProduct(updatedData);

    if (validationError) {
      return res.status(400).json({
        message: validationError,
      });
    }

    // Upload replacement image if the admin selected one.
    if (req.file) {
      const result = await cloudinary.uploader.upload(req.file.path, {
        folder: "shoppy/products",
        resource_type: "image",
      });

      uploadedPublicId = result.public_id;

      updatedData.imageUrl = result.secure_url;
      updatedData.imagePublicId = result.public_id;
    }

    const oldPublicId = product.imagePublicId;

    product.name = updatedData.name.trim();
    product.description = updatedData.description.trim();
    product.price = Number(updatedData.price);
    product.category = updatedData.category.trim();
    product.stock = Number(updatedData.stock);

    if (updatedData.imageUrl) {
      product.imageUrl = updatedData.imageUrl;
      product.imagePublicId = updatedData.imagePublicId;
    }

    await product.save();

    // Database save succeeded. Keep the new image.
    uploadedPublicId = null;

    // Delete old image only after the new product data is saved.
    if (
      req.file &&
      oldPublicId &&
      oldPublicId !== product.imagePublicId
    ) {
      await deleteCloudinaryImage(oldPublicId);
    }

    return res.status(200).json({
      message: "Product updated successfully.",
      product,
    });
  } catch (error) {
    console.error("Update product error:", error.message);

    // Clean up newly uploaded image if the update failed.
    if (uploadedPublicId) {
      await deleteCloudinaryImage(uploadedPublicId);
    }

    return res.status(400).json({
      message: error.message || "Unable to update product.",
    });
  } finally {
    await removeTemporaryFile(req.file?.path);
  }
};

// ADMIN: DELETE PRODUCT
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    const imagePublicId = product.imagePublicId;

    // Delete the MongoDB product.
    await product.deleteOne();

    // Delete its Cloudinary image if the public ID exists.
    if (imagePublicId) {
      await deleteCloudinaryImage(imagePublicId);
    }

    return res.status(200).json({
      message: "Product and associated Cloudinary image deleted successfully.",
    });
  } catch (error) {
    console.error("Delete product error:", error.message);

    return res.status(500).json({
      message: "Unable to delete product.",
    });
  }
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
