const mongoose = require('mongoose');
const axios = require('axios');

const API_BASE = process.env.INTERNAL_API_URL || 'http://localhost:5000';

const merchantOrderSchema = new mongoose.Schema({
  merchant_order_id: { type: String, required: true, trim: true },
  weight: { type: Number, required: true, default: 0 },
  width: { type: Number, default: 0 },
  height: { type: Number, default: 0 },
  length: { type: Number, default: 0 },
  payment_type: { type: String, required: true, enum: ['cod', 'non_cod'], default: 'non_cod' },
  cod_amount: { type: Number, default: 0 },
  sender_name: { type: String, required: true, trim: true },
  sender_phone: { type: String, required: true, trim: true },
  pickup_instructions: { type: String, trim: true, default: '' },
  consignee_name: { type: String, required: true, trim: true },
  consignee_phone: { type: String, required: true, trim: true },
  destination_district: { type: String, trim: true, default: '' },
  destination_city: { type: String, required: true, trim: true },
  destination_province: { type: String, trim: true, default: '' },
  destination_postalcode: { type: String, trim: true, default: '' },
  destination_address: { type: String, required: true, trim: true },
  dropoff_lat: { type: Number, default: 0 },
  dropoff_long: { type: Number, default: 0 },
  dropoff_instructions: { type: String, trim: true, default: '' },
  item_value: { type: Number, default: 0 },
  product_details: { type: String, trim: true, default: '' },
  riders: { type: String, trim: true, default: null },
  is_completed: { type: Boolean, default: false },
  completed_blitz_status: { type: String, trim: true, default: null },
  completed_batch_status: { type: String, trim: true, default: null },
  completed_batch_id: { type: Number, default: null },
  completed_driver_name: { type: String, trim: true, default: null },
  completed_driver_contact: { type: String, trim: true, default: null },
  completed_awb_number: { type: String, trim: true, default: null },
}, { timestamps: true });

merchantOrderSchema.index({ merchant_order_id: 1 });
merchantOrderSchema.index({ destination_city: 1 });
merchantOrderSchema.index({ payment_type: 1 });
merchantOrderSchema.index({ sender_name: 1 });
merchantOrderSchema.index({ is_completed: 1 });
merchantOrderSchema.index({ is_completed: 1, sender_name: 1 });

const adminPanelValidationSchema = new mongoose.Schema({
  sender_name: { type: String, required: true, unique: true, trim: true },
  business: { type: Number, required: true },
  city: { type: Number, required: true },
  service_type: { type: Number, required: true },
  business_hub: { type: Number, required: true },
  location: {
    type: { type: String, enum: ['Point'], required: true },
    coordinates: { type: [Number], required: true }
  }
}, { timestamps: true });

adminPanelValidationSchema.index({ location: '2dsphere' });
adminPanelValidationSchema.index({ sender_name: 1 });

const getModel = (project) => {
  const collectionName = `${project}_merchant_orders`;
  if (mongoose.models[collectionName]) {
    delete mongoose.models[collectionName];
  }
  return mongoose.model(collectionName, merchantOrderSchema, collectionName);
};

const getAdminPanelValidationModel = () => {
  const collectionName = 'adminpanel_validations';
  if (mongoose.models[collectionName]) return mongoose.models[collectionName];
  return mongoose.model(collectionName, adminPanelValidationSchema, collectionName);
};

const validateBlitzRequiredFields = (order) => {
  const errors = [];
  if (!order.merchant_order_id?.trim()) errors.push('merchant_order_id missing');
  if (!order.weight || order.weight <= 0) errors.push('weight must be greater than 0');
  if (!order.sender_name?.trim()) errors.push('sender_name missing');
  if (!order.sender_phone?.trim()) errors.push('sender_phone missing');
  if (!order.consignee_name?.trim()) errors.push('consignee_name missing');
  if (!order.consignee_phone?.trim()) errors.push('consignee_phone missing');
  if (!order.destination_city?.trim()) errors.push('destination_city missing');
  if (!order.destination_postalcode?.trim()) errors.push('destination_postalcode missing');
  if (!order.destination_address?.trim()) errors.push('destination_address missing');
  if (order.payment_type !== 'cod' && order.payment_type !== 'non_cod') errors.push('payment_type must be cod or non_cod');
  return errors;
};

const getDriverProjects = async (project, driverId) => {
  try {
    const collectionName = `${project}_delivery`;
    const collection = mongoose.connection.db.collection(collectionName);
    const driverData = await collection.findOne({ driver_id: driverId.toString() });
    if (!driverData || !Array.isArray(driverData.projects) || driverData.projects.length === 0) return null;
    return driverData.projects;
  } catch {
    return null;
  }
};

const getAccountBySenderNames = async (project, senderNames) => {
  try {
    const collectionName = `${project}_delivery`;
    const collection = mongoose.connection.db.collection(collectionName);
    const accounts = await collection.find({ projects: { $in: senderNames } }).toArray();
    const map = {};
    for (const acc of accounts) {
      if (Array.isArray(acc.projects)) {
        for (const proj of acc.projects) {
          if (senderNames.includes(proj)) map[proj] = acc;
        }
      }
    }
    return map;
  } catch {
    return {};
  }
};

const COMPLETED_BLITZ_STATUSES = ['dropoff_done', 'delivered', 'completed'];

const isBlitzStatusCompleted = (status) =>
  COMPLETED_BLITZ_STATUSES.includes((status || '').toLowerCase());

const UPDATABLE_FIELDS = [
  'weight', 'width', 'height', 'length',
  'payment_type', 'cod_amount',
  'sender_name', 'sender_phone', 'pickup_instructions',
  'consignee_name', 'consignee_phone',
  'destination_district', 'destination_city', 'destination_province',
  'destination_postalcode', 'destination_address',
  'dropoff_lat', 'dropoff_long', 'dropoff_instructions',
  'item_value', 'product_details', 'riders',
  'is_completed', 'completed_blitz_status', 'completed_batch_status',
  'completed_batch_id', 'completed_driver_name', 'completed_driver_contact',
  'completed_awb_number',
];

exports.uploadMerchantOrders = async (req, res) => {
  try {
    const { project } = req.params;
    const { data } = req.body;

    if (!data || !Array.isArray(data) || data.length === 0) {
      return res.status(400).json({ success: false, message: 'No data provided or invalid format' });
    }

    const seenIds = new Set();
    const uniqueData = [];

    for (const item of data) {
      const id = item.merchant_order_id;
      if (!id || seenIds.has(id)) continue;
      seenIds.add(id);
      uniqueData.push(item);
    }

    if (uniqueData.length === 0) {
      return res.json({ success: true, message: 'Upload completed', count: 0, inserted: 0, updated: 0, collection: `${project}_merchant_orders` });
    }

    const Model = getModel(project);

    const bulkOps = uniqueData.map(item => {
      const updateFields = {};
      UPDATABLE_FIELDS.forEach(field => {
        if (item[field] !== undefined) updateFields[field] = item[field];
      });
      return {
        updateOne: {
          filter: { merchant_order_id: item.merchant_order_id },
          update: { $set: updateFields },
          upsert: true,
        }
      };
    });

    const result = await Model.bulkWrite(bulkOps, { ordered: false });

    res.json({
      success: true,
      message: 'Upload completed',
      count: (result.upsertedCount || 0) + (result.modifiedCount || 0),
      inserted: result.upsertedCount || 0,
      updated: result.modifiedCount || 0,
      collection: `${project}_merchant_orders`
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to upload merchant orders', error: error.message });
  }
};

exports.getAllMerchantOrdersAdmin = async (req, res) => {
  try {
    const { project } = req.params;
    const Model = getModel(project);
    const data = await Model.find().sort({ createdAt: -1 });
    res.json({ success: true, count: data.length, data, collection: `${project}_merchant_orders` });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch merchant orders', error: error.message });
  }
};

exports.getAllMerchantOrders = async (req, res) => {
  try {
    const { project } = req.params;
    const { driver_id } = req.mitra;
    const { include_completed } = req.query;
    const Model = getModel(project);
    const driverProjects = await getDriverProjects(project, driver_id);

    const senderFilter = driverProjects && driverProjects.length > 0
      ? { sender_name: { $in: driverProjects } }
      : {};

    if (include_completed === 'true') {
      const completedData = await Model.find({
        ...senderFilter,
        $or: [
          { is_completed: true },
          { is_completed: { $ne: true }, completed_batch_id: { $ne: null, $exists: true } },
        ]
      }).sort({ createdAt: -1 }).limit(200);
      return res.json({
        success: true,
        count: completedData.length,
        data: completedData,
        collection: `${project}_merchant_orders`
      });
    }

    const activeData = await Model.find({
      ...senderFilter,
      is_completed: { $ne: true },
      completed_batch_id: { $in: [null, undefined] },
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: activeData.length,
      data: activeData,
      collection: `${project}_merchant_orders`
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch merchant orders', error: error.message });
  }
};

exports.migrateCompletedStatus = async (req, res) => {
  try {
    const { project } = req.params;
    const collection = mongoose.connection.db.collection(`${project}_merchant_orders`);

    const [normalizeResult, markResult] = await Promise.all([
      collection.updateMany(
        { $or: [{ is_completed: null }, { is_completed: { $exists: false } }] },
        { $set: { is_completed: false } }
      ),
      collection.updateMany(
        {
          is_completed: { $ne: true },
          $or: [
            { completed_batch_id: { $ne: null, $exists: true } },
            { completed_driver_name: { $ne: null, $exists: true } },
            { completed_blitz_status: { $ne: null, $exists: true } },
          ]
        },
        { $set: { is_completed: true } }
      )
    ]);

    res.json({
      success: true,
      message: 'Migration completed',
      normalized: normalizeResult.modifiedCount,
      marked: markResult.modifiedCount,
      modified: normalizeResult.modifiedCount + markResult.modifiedCount
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Migration failed', error: error.message });
  }
};

exports.markOrdersCompletedBulk = async (req, res) => {
  try {
    const { project } = req.params;
    const { completedMap } = req.body;

    if (!completedMap || typeof completedMap !== 'object' || Object.keys(completedMap).length === 0) {
      return res.status(400).json({ success: false, message: 'completedMap is required' });
    }

    const collection = mongoose.connection.db.collection(`${project}_merchant_orders`);
    const bulkOps = Object.entries(completedMap).map(([merchantOrderId, info]) => ({
      updateOne: {
        filter: { merchant_order_id: merchantOrderId, is_completed: { $ne: true } },
        update: {
          $set: {
            is_completed: true,
            completed_blitz_status: info.order_status || null,
            completed_batch_status: info.batch_status || null,
            completed_batch_id: info.batch_id || null,
            completed_driver_name: info.driver_name || null,
            completed_driver_contact: info.driver_contact || null,
            completed_awb_number: info.awb_number || null,
          }
        }
      }
    }));

    const result = await collection.bulkWrite(bulkOps, { ordered: false });

    res.json({
      success: true,
      matched: result.matchedCount,
      modified: result.modifiedCount
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to mark orders completed', error: error.message });
  }
};

exports.deleteAllMerchantOrders = async (req, res) => {
  try {
    const { project } = req.params;
    const Model = getModel(project);
    const result = await Model.deleteMany({});
    res.json({ success: true, message: 'All merchant orders deleted successfully', deletedCount: result.deletedCount, collection: `${project}_merchant_orders` });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete merchant orders', error: error.message });
  }
};

exports.deleteBySenderNames = async (req, res) => {
  try {
    const { project } = req.params;
    const { senderNames } = req.body;

    if (!senderNames || !Array.isArray(senderNames) || senderNames.length === 0) {
      return res.status(400).json({ success: false, message: 'senderNames array is required' });
    }

    const uniqueSenderNames = [...new Set(senderNames.map(s => String(s).trim()).filter(Boolean))];
    const Model = getModel(project);
    const result = await Model.deleteMany({ sender_name: { $in: uniqueSenderNames } });

    res.json({
      success: true,
      message: 'Orders deleted by sender names',
      deletedCount: result.deletedCount,
      senderNames: uniqueSenderNames,
      collection: `${project}_merchant_orders`
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete orders by sender names', error: error.message });
  }
};

exports.getMerchantOrderById = async (req, res) => {
  try {
    const { project, id } = req.params;
    const Model = getModel(project);
    const data = await Model.findById(id);
    if (!data) return res.status(404).json({ success: false, message: 'Merchant order not found' });
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch merchant order', error: error.message });
  }
};

exports.updateMerchantOrder = async (req, res) => {
  try {
    const { project, id } = req.params;
    const updateData = req.body;
    const Model = getModel(project);
    const data = await Model.findByIdAndUpdate(id, { $set: updateData }, { new: true, runValidators: false });
    if (!data) return res.status(404).json({ success: false, message: 'Merchant order not found' });
    res.json({ success: true, message: 'Merchant order updated successfully', data });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update merchant order', error: error.message });
  }
};

exports.deleteMerchantOrder = async (req, res) => {
  try {
    const { project, id } = req.params;
    const Model = getModel(project);
    const data = await Model.findByIdAndDelete(id);
    if (!data) return res.status(404).json({ success: false, message: 'Merchant order not found' });
    res.json({ success: true, message: 'Merchant order deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete merchant order', error: error.message });
  }
};

exports.validateSender = async (req, res) => {
  try {
    const { senderName } = req.body;
    if (!senderName) return res.status(400).json({ success: false, message: 'Sender name is required' });
    const ValidationModel = getAdminPanelValidationModel();
    const validation = await ValidationModel.findOne({ sender_name: senderName });
    if (!validation) {
      return res.status(404).json({ success: false, message: `Sender "${senderName}" not registered in AdminPanel Validations` });
    }
    res.json({ success: true, message: 'Sender validated successfully', data: validation });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to validate sender', error: error.message });
  }
};

exports.validateMultipleSenders = async (req, res) => {
  try {
    const { senderNames } = req.body;
    if (!senderNames || !Array.isArray(senderNames) || senderNames.length === 0) {
      return res.status(400).json({ success: false, message: 'senderNames array is required' });
    }
    const ValidationModel = getAdminPanelValidationModel();
    const uniqueSenderNames = [...new Set(senderNames)];
    const validationEntries = await ValidationModel.find({ sender_name: { $in: uniqueSenderNames } });
    const validationMap = {};
    validationEntries.forEach(entry => { validationMap[entry.sender_name] = entry; });
    const invalidSenders = uniqueSenderNames.filter(name => !validationMap[name]);
    if (invalidSenders.length > 0) {
      return res.status(404).json({
        success: false,
        message: `Sender berikut tidak terdaftar di AdminPanel Validations: ${invalidSenders.join(', ')}`,
        invalidSenders
      });
    }
    res.json({ success: true, message: 'All senders validated successfully', data: validationMap });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to validate senders', error: error.message });
  }
};

exports.getSenderCoordinates = async (req, res) => {
  try {
    const { senderNames } = req.body;
    if (!senderNames || !Array.isArray(senderNames) || senderNames.length === 0) {
      return res.status(400).json({ success: false, message: 'senderNames array is required' });
    }
    const ValidationModel = getAdminPanelValidationModel();
    const uniqueSenderNames = [...new Set(senderNames.filter(Boolean))];
    const validationEntries = await ValidationModel.find(
      { sender_name: { $in: uniqueSenderNames } },
      { sender_name: 1, location: 1, business: 1, city: 1, service_type: 1, business_hub: 1 }
    );
    const coordinatesMap = {};
    const foundNames = [];
    const notFoundNames = [];
    validationEntries.forEach(entry => {
      if (entry.location?.coordinates?.length === 2) {
        const [lng, lat] = entry.location.coordinates;
        if (lat && lng && lat !== 0 && lng !== 0) {
          coordinatesMap[entry.sender_name] = {
            lat, lng,
            business: entry.business,
            city: entry.city,
            service_type: entry.service_type,
            business_hub: entry.business_hub,
            location: entry.location
          };
          foundNames.push(entry.sender_name);
        } else {
          notFoundNames.push(entry.sender_name);
        }
      } else {
        notFoundNames.push(entry.sender_name);
      }
    });
    uniqueSenderNames.forEach(name => {
      if (!coordinatesMap[name] && !notFoundNames.includes(name)) notFoundNames.push(name);
    });
    res.json({
      success: true,
      data: coordinatesMap,
      found: foundNames,
      notFound: notFoundNames,
      totalRequested: uniqueSenderNames.length,
      totalFound: foundNames.length
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get sender coordinates', error: error.message });
  }
};

exports.markOrdersCompleted = async (project, completedOrdersMap) => {
  if (!project || !completedOrdersMap || Object.keys(completedOrdersMap).length === 0) return;
  try {
    const collection = mongoose.connection.db.collection(`${project}_merchant_orders`);
    const bulkOps = Object.entries(completedOrdersMap).map(([merchantOrderId, info]) => ({
      updateOne: {
        filter: { merchant_order_id: merchantOrderId, is_completed: false },
        update: {
          $set: {
            is_completed: true,
            completed_blitz_status: info.order_status || null,
            completed_batch_status: info.batch_status || null,
            completed_batch_id: info.batch_id || null,
            completed_driver_name: info.driver_name || null,
            completed_driver_contact: info.driver_contact || null,
            completed_awb_number: info.awb_number || null,
          }
        }
      }
    }));
    if (bulkOps.length > 0) await collection.bulkWrite(bulkOps, { ordered: false });
  } catch {}
};

exports.assignWithBlitz = async (req, res) => {
  try {
    const { project } = req.params;
    const { orderIds, driverId, driverName, driverPhone, activeBatchId, validationData, batchOnly } = req.body;
    const isBatchOnly = batchOnly === true || batchOnly === 'true';

    if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
      return res.status(400).json({ success: false, message: 'No order IDs provided' });
    }

    if (!isBatchOnly && (!driverId || !driverName || !driverPhone)) {
      return res.status(400).json({ success: false, message: 'Driver information incomplete' });
    }

    if (!validationData) {
      return res.status(400).json({ success: false, message: 'Validation data is required' });
    }

    const authorizationHeader = req.headers.authorization;
    const Model = getModel(project);

    const objectIds = orderIds.reduce((acc, id) => {
      try { acc.push(new mongoose.Types.ObjectId(id)); } catch {}
      return acc;
    }, []);

    const ordersToAssign = await Model.find({ _id: { $in: objectIds }, is_completed: false }).lean();

    if (ordersToAssign.length === 0) {
      return res.status(404).json({ success: false, message: 'No matching active orders found' });
    }

    const invalidOrders = [];
    for (const order of ordersToAssign) {
      const errors = validateBlitzRequiredFields(order);
      if (errors.length > 0) invalidOrders.push({ merchantOrderId: order.merchant_order_id, errors });
    }

    if (invalidOrders.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot assign: ${invalidOrders.length} order(s) have missing or invalid required fields`,
        invalidOrders,
        suggestion: 'Please check and fix the order data before assigning.'
      });
    }

    const uniqueSenderNames = [...new Set(ordersToAssign.map(o => o.sender_name).filter(Boolean))];
    const accountBySender = await getAccountBySenderNames(project, uniqueSenderNames);

    const forwardHeaders = {
      'Content-Type': 'application/json',
      ...(authorizationHeader ? { Authorization: authorizationHeader } : {})
    };

    if (!isBatchOnly && activeBatchId) {
      const merchantOrderIds = ordersToAssign.map(o => o.merchant_order_id);
      try {
        const [validateResponse] = await Promise.all([
          axios.post(
            `${API_BASE}/api/blitz-proxy/validate-batch-orders`,
            { sequenceType: 1, batchId: activeBatchId, merchantOrderIds, hubId: validationData.business_hub },
            { headers: forwardHeaders, timeout: 60000 }
          )
        ]);

        if (!validateResponse.data.result) throw new Error('Validation failed');

        const addResponse = await axios.post(
          `${API_BASE}/api/blitz-proxy/add-batch-orders`,
          { sequenceType: 1, batchId: activeBatchId, merchantOrderIds, hubId: validationData.business_hub },
          { headers: forwardHeaders, timeout: 60000 }
        );

        if (addResponse.data.result) {
          return res.json({
            success: true,
            message: `Successfully added ${ordersToAssign.length} orders to existing batch`,
            assignedCount: ordersToAssign.length,
            batchId: activeBatchId,
            addedToExistingBatch: true,
            blitzSynced: true,
            batchOnly: false,
            driverInfo: { driverId, driverName, assignmentId: addResponse.data.data?.assignment?.id }
          });
        }
      } catch {}
    }

    let createBatchResponse;
    try {
      createBatchResponse = await axios.post(
        `${API_BASE}/api/blitz-proxy/create-batch-with-driver`,
        {
          orders: ordersToAssign,
          driverId, driverName, driverPhone,
          business: validationData.business,
          city: validationData.city,
          serviceType: validationData.service_type,
          hubId: validationData.business_hub,
          coordinates: validationData.location.coordinates,
          project, batchOnly: isBatchOnly, accountBySender
        },
        { headers: forwardHeaders, timeout: 180000 }
      );
    } catch (blitzError) {
      const blitzData = blitzError.response?.data;
      const blitzMsg = blitzData?.message || blitzError.message;
      return res.status(blitzError.response?.status || 500).json({
        success: false,
        message: blitzMsg,
        blitz_error: blitzData,
        validation_errors: blitzData?.validation_errors || [],
        assignedCount: objectIds.length
      });
    }

    if (createBatchResponse.data.success) {
      return res.json({
        success: true,
        message: isBatchOnly
          ? `Batch berhasil dibuat untuk ${ordersToAssign.length} order (tanpa assign driver)`
          : `Successfully created batch and assigned ${ordersToAssign.length} orders`,
        assignedCount: ordersToAssign.length,
        batchId: createBatchResponse.data.batchId,
        blitzSynced: true,
        batchOnly: isBatchOnly,
        uploaded: createBatchResponse.data.uploadedCount > 0,
        uploadedCount: createBatchResponse.data.uploadedCount || 0,
        skippedCount: createBatchResponse.data.skippedCount || 0,
        ...(!isBatchOnly && { driverInfo: { driverId, driverName, assignmentId: createBatchResponse.data.assignmentId } })
      });
    }

    return res.status(400).json({
      success: false,
      message: createBatchResponse.data.message || 'Batch creation failed',
      blitz_error: createBatchResponse.data.blitz_error || null,
      validation_errors: createBatchResponse.data.validation_errors || [],
      assignedCount: objectIds.length
    });

  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to assign orders', error: error.message });
  }
};