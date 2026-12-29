'use strict';
import assert from 'assert';
import _ from 'lodash';
import mongoose from 'mongoose';
import dbHelpers from '../helpers/db-helpers.js';
import async from 'async';
let fngInstance;
before(function (done) {
    dbHelpers.setUpDB(mongoose, function (fngRet) {
        fngInstance = fngRet;
        done();
    });
});
after(async function () {
    await dbHelpers.dropDb(mongoose);
});
describe('API tests', function () {
    describe('original API', function () {
        it('returns models', function () {
            const mockReq = {};
            const mockRes = {
                send: function (models) {
                    assert.equal(models.length, 11);
                    assert(_.find(models, function (resource) {
                        return resource.resourceName === 'b_using_options';
                    }).options.hide.indexOf('login') > -1, 'must send login as a hidden field');
                }
            };
            fngInstance.models()(mockReq, mockRes);
        });
        it('returns straight schema', function (done) {
            const mockReq = { params: { resourceName: 'a_unadorned_mongoose' } };
            const mockRes = {
                send: function (schema) {
                    let keys = Object.keys(schema);
                    assert.equal(keys.length, 8);
                    assert.equal(schema[keys[0]].path, 'surname');
                    assert.equal(schema[keys[1]].path, 'forename');
                    assert.equal(schema[keys[2]].path, 'phone');
                    assert.equal(schema[keys[3]].path, 'weight');
                    assert.equal(schema[keys[4]].path, 'eyeColour');
                    assert.equal(schema[keys[5]].path, 'dateOfBirth');
                    assert.equal(schema[keys[6]].path, 'accepted');
                    assert.equal(schema[keys[7]].path, '_id');
                    done();
                }
            };
            fngInstance.schema()(mockReq, mockRes);
        });
        it('returns nested schema', function (done) {
            const mockReq = { params: { resourceName: 'f_nested_schema' } };
            const mockRes = {
                send: function (schema) {
                    let keys = Object.keys(schema);
                    assert.equal(keys.length, 5);
                    assert.equal(keys[0], 'surname');
                    assert.equal(schema[keys[0]].path, 'surname');
                    assert.equal(keys[1], 'forename');
                    assert.equal(schema[keys[1]].path, 'forename');
                    assert.equal(keys[2], 'aTest');
                    assert.equal(schema[keys[2]].path, 'aTest');
                    assert.equal(keys[3], 'exams');
                    keys = Object.keys(schema[keys[3]].schema);
                    assert.equal(keys.length, 6);
                    assert.equal(keys[0], 'subject');
                    assert.equal(schema.exams.schema[keys[0]].path, 'subject');
                    assert.equal(keys[3], 'result');
                    assert.equal(schema.exams.schema[keys[3]].path, 'result');
                    done();
                }
            };
            fngInstance.schema()(mockReq, mockRes);
        });
        it('returns forms schema', function (done) {
            const mockReq = { params: { resourceName: 'b_using_options', formName: 'justnameandpostcode' } };
            const mockRes = {
                send: function (schema) {
                    let keys = Object.keys(schema);
                    assert.equal(keys.length, 4);
                    assert.equal(schema[keys[0]].path, 'surname');
                    assert.equal(schema[keys[1]].path, 'address.postcode');
                    done();
                }
            };
            fngInstance.schema()(mockReq, mockRes);
        });
        it('supports nested schemas within form schemas', function (done) {
            const mockReq = { params: { resourceName: 'f_nested_schema', formName: 'EnglishAndMaths' } };
            const mockRes = {
                send: function (schema) {
                    let keys = Object.keys(schema);
                    assert.equal(keys.length, 3);
                    assert.equal(schema[keys[0]].path, 'surname');
                    assert.equal(keys[0], 'surname');
                    assert.equal(schema[keys[1]].path, 'forename');
                    assert.equal(keys[1], 'forename');
                    assert.equal(keys[2], 'exams');
                    keys = Object.keys(schema[keys[2]].schema);
                    assert.equal(keys.length, 6);
                    assert.equal(keys[0], 'subject');
                    assert.equal(schema.exams.schema[keys[0]].path, 'subject');
                    assert.equal(keys[3], 'result');
                    assert.equal(schema.exams.schema[keys[3]].path, 'result');
                    assert.equal(keys[4], 'grader');
                    assert.equal(schema.exams.schema[keys[4]].options.form.label, 'Marked by');
                    done();
                }
            };
            fngInstance.schema()(mockReq, mockRes);
        });
        it('allows form schemas to override nested schemas', function (done) {
            const mockReq = { params: { resourceName: 'f_nested_schema', formName: 'ResultsOnly' } };
            const mockRes = {
                send: function (schema) {
                    let keys = Object.keys(schema);
                    assert.equal(keys.length, 3);
                    assert.equal(schema[keys[0]].path, 'surname');
                    assert.equal(keys[0], 'surname');
                    assert.equal(schema[keys[1]].path, 'forename');
                    assert.equal(keys[1], 'forename');
                    assert.equal(keys[2], 'exams');
                    keys = Object.keys(schema[keys[2]].schema);
                    assert.equal(keys.length, 2);
                    assert.equal(keys[0], 'subject');
                    assert.equal(schema.exams.schema[keys[0]].path, 'subject');
                    assert.equal(keys[1], 'result');
                    assert.equal(schema.exams.schema[keys[1]].path, 'result');
                    assert.equal(schema.exams.schema[keys[1]].options.form.label, 'Outcome');
                    done();
                }
            };
            fngInstance.schema()(mockReq, mockRes);
        });
        it('describes the elements of an array, without the internals that Mongoose 9 adds', function (done) {
            const mockReq = { params: { resourceName: 'd_array_example' } };
            const mockRes = {
                send: function (schema) {
                    assert.equal(schema.specialSubjects.caster.instance, 'String');
                    assert(!JSON.stringify(schema).includes('parentSchema'), 'should not include parentSchema');
                    assert(!JSON.stringify(schema).includes('embeddedSchemaType'), 'should use the name caster');
                    done();
                }
            };
            fngInstance.schema()(mockReq, mockRes);
        });
        it('supports enums with values and labels', function (done) {
            const mockReq = { params: { resourceName: 'b_using_options' } };
            const mockRes = {
                send: function (schema) {
                    assert.equal(schema['education'].enumValues[1], 'univ');
                    assert.equal(schema['education'].options.enum.values[1], 'univ');
                    assert.equal(schema['education'].options.enum.labels[1], 'University');
                    assert.equal(schema['education'].validators[0].enumValues[1], 'univ');
                    done();
                }
            };
            fngInstance.schema()(mockReq, mockRes);
        });
    });
    describe('API', function () {
        describe('document read', function () {
            let bData, status;
            function getItem(id, query, cb) {
                const mockReq = {
                    url: '/b_using_options/' + id,
                    params: { resourceName: 'b_using_options', id: id },
                    query: query
                };
                const mockRes = {
                    status: function (data) {
                        status = data;
                        return this;
                    },
                    send: function (data) {
                        cb(null, data);
                    }
                };
                fngInstance.entityGet()(mockReq, mockRes);
            }
            describe('simple', function () {
                before(function (done) {
                    getItem('519a6075b320153869b175e0', {}, function (err, result) {
                        if (err) {
                            throw err;
                        }
                        bData = result;
                        done();
                    });
                });
                it('should send a record', function () {
                    assert(status === 200);
                    assert(bData);
                });
                it('should not send secure fields of a modified schema', function () {
                    assert(bData.surname, 'Must send surname');
                    assert(bData.forename, 'Must send forename');
                    assert(!bData.login, 'Must not send secure login field');
                    assert(!bData.passwordHash, 'Must not send secure password hash field');
                    assert(bData.email, 'Must send email');
                    assert(bData.weight, 'Must send weight');
                    assert(bData.accepted, 'Must send accepted');
                    assert(bData.interviewScore, 'Must send interview score');
                    assert(bData.freeText, 'Must send freetext');
                });
                it('should not send secure fields of a modified subschema', function () {
                    assert(bData.address.line1, 'Must send line1');
                    assert(bData.address.town, 'Must send town');
                    assert(bData.address.postcode, 'Must send postcode');
                    assert(!bData.address.surveillance, 'Must not send secure surveillance field');
                });
            });
            describe('projection', function () {
                before(function (done) {
                    getItem('519a6075b320153869b175e0', { p: { surname: 1, forename: 1, login: 1, 'address.line1': 1, 'address.surveillance': 1 } }, function (err, result) {
                        if (err) {
                            throw err;
                        }
                        bData = result;
                        done();
                    });
                });
                it('should send a record', function () {
                    assert(bData);
                    assert(status === 200);
                });
                it('should not send secure fields of a modified schema', function () {
                    assert(bData.surname, 'Must send surname');
                    assert(bData.forename, 'Must send forename');
                    assert(!bData.login, 'Must not send secure login field');
                    assert(!bData.passwordHash, 'Must not send secure password hash field');
                    assert(!bData.email, 'Must not send email');
                    assert(!bData.weight, 'Must not send weight');
                    assert(!bData.accepted, 'Must not send accepted');
                    assert(!bData.interviewScore, 'Must not send interview score');
                    assert(!bData.freeText, 'Must not send freetext');
                });
                it('should not send secure fields of a modified subschema', function () {
                    assert(bData.address.line1, 'Must send line1');
                    assert(!bData.address.town, 'Must not send town');
                    assert(!bData.address.postcode, 'Must not send postcode');
                    assert(!bData.address.surveillance, 'Must not send secure surveillance field');
                });
            });
            describe('findFunc filter', function () {
                before(function (done) {
                    getItem('519a6075b440153869b155e0', {}, function (err, result) {
                        if (err) {
                            throw err;
                        }
                        bData = result;
                        done();
                    });
                });
                it('should not send a record', function () {
                    assert(!bData || !bData.success);
                    assert(status === 404);
                });
            });
            describe('invalid ObjectId', function () {
                before(function (done) {
                    getItem('not-an-object-id', {}, function (err, result) {
                        if (err) {
                            throw err;
                        }
                        bData = result;
                        done();
                    });
                });
                it('should return 404 Record not found rather than a 400 CastError', function () {
                    assert.strictEqual(status, 404);
                    assert.strictEqual(bData.success, false);
                    assert.strictEqual(bData.err, 'Record not found');
                });
            });
        });
        describe('collection read', function () {
            let aData, aPtr, bData, bPtr;
            function getCollection(model, cb) {
                const mockReq = {
                    url: '/' + model,
                    params: { resourceName: model }
                };
                const mockRes = {
                    send: function (data) {
                        cb(null, data);
                    }
                };
                fngInstance.collectionGet()(mockReq, mockRes);
            }
            before(function (done) {
                async.auto({
                    aData: function (cb) {
                        getCollection('a_unadorned_mongoose', cb);
                    },
                    bData: function (cb) {
                        getCollection('b_using_options', cb);
                    }
                }, function (err, results) {
                    if (err) {
                        throw err;
                    }
                    aData = results['aData'];
                    aPtr = aData.find(function (obj) {
                        return obj.surname === 'TestPerson1';
                    });
                    bData = results['bData'];
                    bPtr = bData.find(function (obj) {
                        return obj.surname === 'IsAccepted1';
                    });
                    done();
                });
            });
            it('should send the right number of records', function () {
                assert.equal(aData.length, 2);
            });
            it('should send the all the fields of mongoose schema', function () {
                assert(aPtr.surname, 'must send surname');
                assert(aPtr.forename, 'must send forename');
                assert(aPtr.weight, 'must send weight');
                assert(aPtr.eyeColour, 'must send eyeColour');
                assert(aPtr.dateOfBirth, 'must send dob');
                assert.equal(aPtr.accepted, false, 'must send accepted');
            });
            it('should filter out records that do not match the find func', function () {
                assert.equal(bData.length, 2);
            });
            it('should not let a filter replace the find func', function (done) {
                const mockReq = {
                    url: '/b_using_options',
                    params: { resourceName: 'b_using_options' },
                    query: { f: JSON.stringify({ accepted: false }) }
                };
                const mockRes = {
                    send: function (data) {
                        try {
                            assert.equal(data.length, 0);
                            done();
                        } catch (e) {
                            done(e);
                        }
                    }
                };
                fngInstance.collectionGet()(mockReq, mockRes);
            });
            it('should still apply a filter alongside the find func', function (done) {
                const mockReq = {
                    url: '/b_using_options',
                    params: { resourceName: 'b_using_options' },
                    query: { f: JSON.stringify({ surname: 'IsAccepted1' }) }
                };
                const mockRes = {
                    send: function (data) {
                        try {
                            assert.equal(data.length, 1);
                            assert.equal(data[0].surname, 'IsAccepted1');
                            done();
                        } catch (e) {
                            done(e);
                        }
                    }
                };
                fngInstance.collectionGet()(mockReq, mockRes);
            });
            it('should not send secure fields of a modified schema', function () {
                assert(bPtr.surname, 'Must send surname');
                assert(bPtr.forename, 'Must send forename');
                assert.equal(Object.keys(bPtr).indexOf('login'), -1, 'Must not send secure login field');
                assert.equal(Object.keys(bPtr).indexOf('passwordHash'), -1, 'Must not send secure password hash field');
                assert(bPtr.email, 'Must send email');
                assert(bPtr.weight, 'Must send weight');
                assert(bPtr.accepted, 'Must send accepted');
                assert(bPtr.interviewScore, 'Must send interview score');
                assert(bPtr.freeText, 'Must send freetext');
            });
            it('should not send secure fields of a modified subschema', function () {
                assert(bPtr.address.line1, 'Must send line1');
                assert(bPtr.address.town, 'Must send town');
                assert(bPtr.address.postcode, 'Must send postcode');
                assert.equal(Object.keys(bPtr).indexOf('address.surveillance'), -1, 'Must not send secure surveillance field');
            });
        });
        describe('collection projection', function () {
            let aData, aPtr, bData, bPtr;
            function getCollectionProjection(model, proj, cb) {
                const mockReq = {
                    url: '/' + model,
                    query: { p: JSON.stringify(proj) },
                    params: { resourceName: model }
                };
                const mockRes = {
                    send: function (data) {
                        cb(null, data);
                    }
                };
                fngInstance.collectionGet()(mockReq, mockRes);
            }
            before(function (done) {
                async.auto({
                    aData: function (cb) {
                        getCollectionProjection('a_unadorned_mongoose', { forename: 0, weight: 0 }, cb);
                    },
                    bData: function (cb) {
                        getCollectionProjection('b_using_options', { surname: 1, weight: 1, login: 1, 'address.surveillance': 1, 'address.line1': 1 }, cb);
                    }
                }, function (err, results) {
                    if (err) {
                        throw err;
                    }
                    aData = results['aData'];
                    aPtr = aData.find(function (obj) {
                        return obj.surname === 'TestPerson1';
                    });
                    bData = results['bData'];
                    bPtr = bData.find(function (obj) {
                        return obj.surname === 'IsAccepted1';
                    });
                    done();
                });
            });
            it('should send the right number of records', function () {
                assert.strictEqual(aData.length, 2);
            });
            it('should suppress unselected fields', function () {
                assert(aPtr.surname, 'must send surname');
                assert(!aPtr.forename, 'must not send forename');
                assert(!aPtr.weight, 'must not send weight');
                assert(aPtr.eyeColour, 'must send eyeColour');
                assert(aPtr.dateOfBirth, 'must send dob');
                assert.strictEqual(aPtr.accepted, false, 'must send accepted');
            });
            it('should send select fields unless they are secure', function () {
                assert(bPtr.surname, 'Must send surname');
                assert(!bPtr.forename, 'Must not send forename');
                assert(!bPtr.login, 'Must not send secure login field');
                assert(!bPtr.passwordHash, 'Must not send secure password hash field');
                assert(!bPtr.email, 'Must not send email');
                assert(bPtr.weight, 'Must send weight');
                assert(!bPtr.accepted, 'Must not send accepted');
                assert(!bPtr.interviewScore, 'Must not send interview score');
                assert(!bPtr.freeText, 'Must not send freetext');
            });
            it('should not send secure fields of a modified subschema', function () {
                assert(bPtr.address.line1, 'Must send line1');
                assert(!bPtr.address.town, 'Must not send town');
                assert(!bPtr.address.postcode, 'Must not send postcode');
                assert(!bPtr.address.surveillance, 'Must not send secure surveillance field');
            });
        });
        describe('data update', function () {
            let id;
            it('should create a record', function (done) {
                const mockReq = {
                    url: '/b_using_options',
                    params: { resourceName: 'b_using_options' },
                    body: { 'surname': 'TestCreate', 'accepted': true },
                    ip: '192.168.99.99'
                };
                const mockRes = {
                    send: function (data) {
                        assert(data._id, 'Must return the id');
                        id = data._id;
                        assert.equal(data.surname, 'TestCreate');
                        assert.equal(data.accepted, true);
                        assert.equal(data.ipAddress, '192.168.99.99');
                        done();
                    }
                };
                fngInstance.collectionPost()(mockReq, mockRes);
            });
            it('should update a record', function (done) {
                const mockReq = {
                    url: '/b_using_options/' + id,
                    params: { resourceName: 'b_using_options', id: id },
                    body: { 'forename': 'Alfie' }
                };
                const mockRes = {
                    send: function (data) {
                        assert.equal(data.forename, 'Alfie');
                        done();
                    }
                };
                fngInstance.entityPut()(mockReq, mockRes);
            });
            it('should delete a record', function (done) {
                const mockReq = {
                    url: '/b_using_options/' + id,
                    params: { resourceName: 'b_using_options', id: id }
                };
                const mockRes = {
                    status: function (code) {
                        assert.strictEqual(code, 200);
                        return this;
                    },
                    send: function () {
                        done();
                    }
                };
                fngInstance.entityDelete()(mockReq, mockRes);
            });
        });
        describe('Secure fields', function () {
            it('should not be transmitted in a listing', function (done) {
                const mockReq = {
                    url: 'c_subdoc_example',
                    params: {
                        resourceName: 'c_subdoc_example',
                        id: '519aaaaab320153869b175e0'
                    }
                };
                const mockRes = {
                    send: function (data) {
                        assert.equal(data.length, 2);
                        const dataPtr = data.find(function (obj) {
                            return obj.surname === 'Anderson';
                        });
                        assert.equal(dataPtr.passwordHash, undefined);
                        assert.notEqual(dataPtr.interview.score, undefined);
                        assert.equal(dataPtr.interview.interviewHash, undefined);
                        done();
                    }
                };
                fngInstance.collectionGet()(mockReq, mockRes);
            });
            it('should not be transmitted in an entity get', function (done) {
                const mockReq = {
                    url: 'c_subdoc_example/519aaaaab320153869b175e0',
                    params: {
                        resourceName: 'c_subdoc_example',
                        id: '519aaaaab320153869b175e0'
                    }
                };
                const mockRes = {
                    status: function (code) {
                        assert.strictEqual(code, 200);
                        return this;
                    },
                    send: function (data) {
                        assert.equal(data.surname, 'Anderson');
                        assert.equal(data.passwordHash, undefined);
                        assert.notEqual(data.interview.score, undefined);
                        assert.equal(data.interview.interviewHash, undefined);
                        done();
                    }
                };
                fngInstance.entityGet()(mockReq, mockRes);
            });
            it('should not be overwritten by nulls and should not be transmitted on update', function (done) {
                const mockReq = {
                    url: '/c_subdoc_example/519aaaaab320153869b175e0',
                    params: { resourceName: 'c_subdoc_example', id: '519aaaaab320153869b175e0' },
                    body: {
                        'surname': 'Anderson',
                        'forename': 'John',
                        'weight': 124,
                        'hairColour': 'Brown',
                        'accepted': true,
                        'interview': { 'score': 97, 'date': '23 Mar 2013' }
                    }
                };
                const mockRes = {
                    send: async function (data) {
                        assert.equal(data.weight, 124);
                        assert.equal(data.passwordHash, undefined);
                        assert.equal(data.interview.score, 97);
                        assert.equal(data.interview.interviewHash, undefined);
                        const resource = fngInstance.getResource('c_subdoc_example');
                        const dataOnDisk = await resource.model.findById('519aaaaab320153869b175e0');
                        assert.equal(dataOnDisk.weight, 124);
                        assert.equal(dataOnDisk.passwordHash, 'top secret');
                        assert.equal(dataOnDisk.interview.score, 97);
                        assert.equal(dataOnDisk.interview.interviewHash, 'you think I would tell you?');
                        done();
                    }
                };
                fngInstance.entityPut()(mockReq, mockRes);
            });
        });
        describe('Filtering records', function () {
            let id;
            it('should create a record', function (done) {
                const mockReq = {
                    url: '/b_using_options',
                    params: { resourceName: 'b_using_options' },
                    body: { 'surname': 'TestCreate', 'forename': 'Alice', 'accepted': false },
                    ip: '192.168.99.99'
                };
                const mockRes = {
                    send: function (data) {
                        assert(data._id, 'Must return the id');
                        id = data._id;
                        assert.equal(data.surname, 'TestCreate');
                        assert.equal(data.accepted, false);
                        assert.equal(data.ipAddress, '192.168.99.99');
                        done();
                    }
                };
                fngInstance.collectionPost()(mockReq, mockRes);
            });
            it('should not update a record', function (done) {
                const mockReq = {
                    url: '/b_using_options/' + id,
                    params: { resourceName: 'b_using_options', id: id },
                    body: { 'forename': 'Alfie' }
                };
                const mockRes = {
                    status: function (code) {
                        assert.strictEqual(code, 404);
                        return this;
                    },
                    send: function (data) {
                        assert.equal(data.success, false);
                        done();
                    }
                };
                fngInstance.entityPut()(mockReq, mockRes);
            });
            it('should not delete a record', function (done) {
                const mockReq = {
                    url: '/b_using_options/' + id,
                    params: { resourceName: 'b_using_options', id: id }
                };
                const mockRes = {
                    status: function (code) {
                        assert.strictEqual(code, 404);
                        return this;
                    },
                    send: function (data) {
                        assert(!data.success, 'Was allowed to delete document');
                        done();
                    }
                };
                fngInstance.entityDelete()(mockReq, mockRes);
            });
        });
        describe('deleting a record that is in use', function () {
            const ObjectIdType = mongoose.Schema.Types.ObjectId;
            const typeName = ObjectIdType.name;
            let teacherId;
            function deleteTeacher() {
                return new Promise((resolve) => {
                    const mockReq = {
                        url: '/b_using_options/' + teacherId,
                        params: { resourceName: 'b_using_options', id: teacherId.toString() }
                    };
                    let status;
                    const mockRes = {
                        status: function (code) {
                            status = code;
                            return this;
                        },
                        send: function (message) {
                            resolve({ status, message });
                        }
                    };
                    fngInstance.entityDelete()(mockReq, mockRes);
                });
            }
            function setTypeName(name) {
                Object.defineProperty(ObjectIdType, 'name', { value: name, configurable: true });
                // the list of what can refer to a resource is only worked out once
                delete fngInstance.getResource('b_using_options').options.dependents;
            }
            beforeEach(async function () {
                const teacher = await mongoose.model('B').create({ surname: 'InUse', accepted: true });
                teacherId = teacher._id;
            });
            afterEach(async function () {
                setTypeName(typeName);
                await mongoose.connection.db.collection('es').deleteMany({ surname: 'UsesTeacher' });
                await mongoose.connection.db.collection('bs').deleteMany({ surname: 'InUse' });
            });
            // mongoose 9 renamed the class behind Schema.Types.ObjectId
            ['ObjectId', 'SchemaObjectId'].forEach(function (name) {
                it(`is refused when the schema type is called ${name}, until nothing uses it`, async function () {
                    setTypeName(name);
                    await mongoose.connection.db.collection('es').insertOne({ surname: 'UsesTeacher', teacher: teacherId });
                    const refused = await deleteTeacher();
                    assert.strictEqual(refused.status, 400);
                    assert(refused.message.includes('e_referencing_another_collection'), refused.message);
                    assert(await mongoose.model('B').findById(teacherId), 'Must not have deleted it');
                    await mongoose.connection.db.collection('es').deleteMany({ surname: 'UsesTeacher' });
                    const allowed = await deleteTeacher();
                    assert.strictEqual(allowed.status, 200);
                    assert(!(await mongoose.model('B').findById(teacherId)), 'Must have deleted it');
                });
            });
        });
        describe('Search API', function () {
            it('should find a single match', function (done) {
                const mockReq = {
                    url: '/search',
                    query: {
                        q: 'IsAccepted1'
                    }
                };
                const mockRes = {
                    status: function (code) {
                        assert.strictEqual(code, 200);
                        return this;
                    },
                    send: function (data) {
                        assert.equal(data.results.length, 1);
                        done();
                    }
                };
                fngInstance.searchAll()(mockReq, mockRes);
            });
            it('should find two matches', function (done) {
                const mockReq = {
                    url: '/search',
                    query: {
                        q: 'Test'
                    }
                };
                const mockRes = {
                    status: function (code) {
                        assert.strictEqual(code, 200);
                        return this;
                    },
                    send: function (data) {
                        assert.equal(data.results.length, 2);
                        done();
                    }
                };
                fngInstance.searchAll()(mockReq, mockRes);
            });
            it('should not find records that do not meet find function', function (done) {
                const mockReq = {
                    url: '/search',
                    query: {
                        q: 'Jones'
                    }
                };
                const mockRes = {
                    send: function (data) {
                        assert.equal(data.results.length, 0);
                        done();
                    }
                };
                fngInstance.searchAll()(mockReq, mockRes);
            });
            it('should not find records indexed on a no-search field', function (done) {
                const mockReq = {
                    url: '/search',
                    query: {
                        q: 'ReportingIndex'
                    }
                };
                const mockRes = {
                    send: function (data) {
                        assert.equal(data.results.length, 0);
                        done();
                    }
                };
                fngInstance.searchAll()(mockReq, mockRes);
            });
            it('should support searchOrder option', function (done) {
                const mockReq = {
                    url: '/search',
                    query: {
                        q: 'Smi'
                    }
                };
                const mockRes = {
                    status: function (code) {
                        assert.strictEqual(code, 200);
                        return this;
                    },
                    send: function (data) {
                        assert.equal(data.results.length, 10);
                        assert.equal(data.results[0].text, 'Smith00 John00');
                        assert.equal(data.results[9].text, 'Smith10 John10');
                        assert.equal(JSON.stringify(data.results).indexOf('John07'), -1);
                        done();
                    }
                };
                fngInstance.searchAll()(mockReq, mockRes);
            });
            it('should find a record from a partial initial string', function (done) {
                const mockReq = {
                    url: '/search',
                    query: {
                        q: 'ann'
                    }
                };
                const mockRes = {
                    status: function (code) {
                        assert.strictEqual(code, 200);
                        return this;
                    },
                    send: function (data) {
                        assert.equal(data.results.length, 1);
                        assert.equal(data.results[0].id, '51c583d5b5c51226db418f16');
                        assert.equal(data.results[0].resource, 'f_nested_schema');
                        assert.equal(data.results[0].resourceText, 'Exams');
                        assert.equal(data.results[0].text, 'Smith, Anne');
                        done();
                    }
                };
                fngInstance.searchAll()(mockReq, mockRes);
            });
            it('should find a record from multiple partial initial strings', function (done) {
                const mockReq = {
                    url: '/search',
                    query: {
                        q: 'smi john04'
                    },
                    route: { path: '/api/search' }
                };
                const mockRes = {
                    status: function (code) {
                        assert.strictEqual(code, 200);
                        return this;
                    },
                    send: function (data) {
                        assert.notEqual(data.moreCount, 0);
                        assert.equal(data.results[0].text, 'Smith04 John04'); // Double hit should come first
                        assert.equal(data.results[1].text, 'Smith00 John00'); // normal weighting
                        done();
                    }
                };
                fngInstance.searchAll()(mockReq, mockRes);
            });
            /*
              Thought about doing this, but decided it would make it too complicated for users
             */
            it.skip('should find only records that match all partial initial strings concatenated by &', function (done) {
                const mockReq = {
                    url: '/search',
                    query: {
                        q: 'smi&john04'
                    },
                    route: { path: '/api/search' }
                };
                const mockRes = {
                    send: function (data) {
                        assert.notEqual(data.moreCount, 0);
                        assert.equal(data.results.length, 1);
                        assert.equal(data.results[0].text, 'Smith04 John04');
                        done();
                    }
                };
                fngInstance.searchAll()(mockReq, mockRes);
            });
            it('should not repeat a record in the results', function (done) {
                const mockReq = {
                    url: '/search',
                    query: {
                        q: 'smith04 john04'
                    },
                    route: { path: '/api/search' }
                };
                const mockRes = {
                    status: function (code) {
                        assert.strictEqual(code, 200);
                        return this;
                    },
                    send: function (data) {
                        assert.equal(data.results.length, 1);
                        assert.equal(data.results[0].text, 'Smith04 John04');
                        done();
                    }
                };
                fngInstance.searchAll()(mockReq, mockRes);
            });
            it('should support searchResultFormat option', function (done) {
                const mockReq = {
                    url: '/search',
                    query: {
                        q: 'Br'
                    },
                    route: { path: '/api/search' }
                };
                const mockRes = {
                    status: function (code) {
                        assert.strictEqual(code, 200);
                        return this;
                    },
                    send: function (data) {
                        assert.equal(data.results.length, 2);
                        assert.equal(data.results[0].resourceText, 'Exams');
                        assert.equal(data.results[0].resource, 'f_nested_schema');
                        assert.equal(data.results[0].text, 'Brown, John');
                        done();
                    }
                };
                fngInstance.searchAll()(mockReq, mockRes);
            });
            it('will select from a given collection if specified', (done) => {
                const mockReq = {
                    url: '/search',
                    query: {
                        q: 'f_nested_schema:a'
                    },
                    route: { path: '/api/search' }
                };
                const mockRes = {
                    status: function (code) {
                        assert.strictEqual(code, 200);
                        return this;
                    },
                    send: function (data) {
                        assert.equal(data.results.length, 1);
                        assert.equal(data.results[0].resourceText, 'Exams');
                        assert.equal(data.results[0].resource, 'f_nested_schema');
                        assert.equal(data.results[0].text, 'Smith, Anne');
                        done();
                    }
                };
                fngInstance.searchAll()(mockReq, mockRes);
            });
            it('will select from a synonym collection if specified', (done) => {
                const mockReq = {
                    url: '/search',
                    query: {
                        q: 'Exams:a'
                    },
                    route: { path: '/api/search' }
                };
                const mockRes = {
                    status: function (code) {
                        assert.strictEqual(code, 200);
                        return this;
                    },
                    send: function (data) {
                        assert.equal(data.results.length, 1);
                        assert.equal(data.results[0].resourceText, ' ');
                        assert.equal(data.results[0].resource, 'f_nested_schema');
                        assert.equal(data.results[0].text, 'Smith, Anne');
                        done();
                    }
                };
                fngInstance.searchAll()(mockReq, mockRes);
            });
            it('will select from a filtered synonym collection if specified', (done) => {
                const mockReq = {
                    url: '/search',
                    query: {
                        q: 'Retakes:'
                    },
                    route: { path: '/api/search' }
                };
                const mockRes = {
                    status: function (code) {
                        assert.strictEqual(code, 200);
                        return this;
                    },
                    send: function (data) {
                        assert.equal(data.results.length, 1);
                        assert.equal(data.results[0].resource, 'f_nested_schema');
                        assert.equal(data.results[0].text, 'Brown, Jenny');
                        assert.equal(data.results[0].resourceText, 'Retakes');
                        done();
                    }
                };
                fngInstance.searchAll()(mockReq, mockRes);
            });
        });
        describe('Search API with many partial matches', function () {
            // The per-field searches only fetch limit + 200 records each (in searchOrder - surname ascending for G),
            // so these fillers (which all sort before the lower-case targets) swamp them
            const fillers = [];
            for (let i = 0; i < 230; i++) {
                const n = String(i).padStart(3, '0');
                fillers.push({ surname: 'Ab' + n, forename: 'Bob' }, { surname: 'Ac' + n, forename: 'Bob' });
            }
            const targets = [
                { surname: 'ab', forename: 'Yan' },
                { surname: 'ac', forename: 'Zed' },
                { surname: 'zed', forename: 'Quin' }
            ];
            before(async function () {
                await mongoose.connection.db.collection('gs').insertMany([...fillers, ...targets]);
                await mongoose.connection.db.collection('fs').insertOne({ surname: 'Bro', forename: 'Zoe' });
            });
            after(async function () {
                await mongoose.connection.db.collection('gs').deleteMany({ forename: { $in: ['Bob', 'Yan', 'Zed', 'Quin'] } });
                await mongoose.connection.db.collection('fs').deleteMany({ surname: 'Bro' });
            });
            function search(q, check, done) {
                const mockReq = { url: '/search', query: { q }, route: { path: '/api/search' } };
                const mockRes = {
                    send: function (data) {
                        try {
                            check(data);
                            done();
                        } catch (e) {
                            done(e);
                        }
                    }
                };
                fngInstance.searchAll()(mockReq, mockRes);
            }
            it('should put a record matching every word first even when a per-field search misses it', function (done) {
                search('ac z', (data) => {
                    assert.equal(data.results[0].text, 'ac Zed');
                }, done);
            });
            it('should put an exact match first even when a per-field search misses it', function (done) {
                search('ab', (data) => {
                    assert.equal(data.results[0].text, 'ab Yan');
                }, done);
            });
            it('should rank an exact match above prefix matches with a better weighting', function (done) {
                search('bro', (data) => {
                    assert.deepEqual(data.results.map((r) => r.text), ['Bro, Zoe', 'Brown, John', 'Brown, Jenny']);
                }, done);
            });
            it('should rank records matching a longer word above those matching a shorter one', function (done) {
                // every filler matches "b" (on forename) only, and sorts before 'zed Quin' (which matches "zed" only)
                search('b zed', (data) => {
                    assert.equal(data.results[0].text, 'zed Quin');
                }, done);
            });
            it('should ignore repeated and trailing spaces', function (done) {
                search('ac  z ', (data) => {
                    assert.equal(data.results[0].text, 'ac Zed');
                    assert(!data.results.some((r) => r.text.startsWith('Brown')), 'Matched records that match neither word');
                }, done);
            });
        });
        describe('Search API exact match bonus opt-out', function () {
            before(async function () {
                // C has default searchImportance (99), G has searchImportance 1
                await mongoose.connection.db.collection('cs').insertOne({ surname: 'Quoll' });
                await mongoose.connection.db.collection('gs').insertOne({ surname: 'Quollson', forename: 'Ann' });
            });
            after(async function () {
                delete fngInstance.getResource('c_subdoc_example').options.searchExactBonus;
                await mongoose.connection.db.collection('cs').deleteMany({ surname: 'Quoll' });
                await mongoose.connection.db.collection('gs').deleteMany({ surname: 'Quollson' });
            });
            function search(check, done) {
                const mockReq = { url: '/search', query: { q: 'quoll' }, route: { path: '/api/search' } };
                const mockRes = {
                    send: function (data) {
                        try {
                            check(data.results.map((r) => r.text));
                            done();
                        } catch (e) {
                            done(e);
                        }
                    }
                };
                fngInstance.searchAll()(mockReq, mockRes);
            }
            it('should rank an exact match above a more important resource by default', function (done) {
                search((texts) => assert.deepEqual(texts, ['Quoll', 'Quollson Ann']), done);
            });
            it('should not when the resource opts out of the exact match bonus', function (done) {
                fngInstance.getResource('c_subdoc_example').options.searchExactBonus = false;
                search((texts) => assert.deepEqual(texts, ['Quollson Ann', 'Quoll']), done);
            });
        });
        describe('Search API ranking of whole phrase matches', function () {
            before(async function () {
                // C has default searchImportance (99), G has searchImportance 1
                await mongoose.connection.db.collection('cs').insertOne({ surname: 'Quill Tern' });
                await mongoose.connection.db.collection('gs').insertOne({ surname: 'Quill', forename: 'Tern' });
            });
            after(async function () {
                await mongoose.connection.db.collection('cs').deleteMany({ surname: 'Quill Tern' });
                await mongoose.connection.db.collection('gs').deleteMany({ surname: 'Quill' });
            });
            it('should rank every word matching in separate fields equally with the whole phrase matching one field', function (done) {
                const mockReq = { url: '/search', query: { q: 'quill tern' }, route: { path: '/api/search' } };
                const mockRes = {
                    send: function (data) {
                        try {
                            assert.deepEqual(data.results.map((r) => r.resource + ' ' + r.text), ['g_conditional_fields Quill Tern', 'c_subdoc_example Quill Tern']);
                            done();
                        } catch (e) {
                            done(e);
                        }
                    }
                };
                fngInstance.searchAll()(mockReq, mockRes);
            });
        });
        describe('MongoDB selection', function () {
            it('Should filter', function (done) {
                const mockReq = {
                    url: '/f_nested_schema',
                    query: {
                        f: '{"exams.subject":"Physics"}'
                    },
                    params: { resourceName: 'f_nested_schema' }
                };
                const mockRes = {
                    send: function (data) {
                        assert.equal(data.length, 1);
                        done();
                    }
                };
                fngInstance.collectionGet()(mockReq, mockRes);
            });
            it('Should aggregate and return appropriate records', function (done) {
                const mockReq = {
                    url: '/api/f_nested_schema',
                    query: {
                        a: '[{"$unwind":"$exams"},{"$sort":{"exams.score":1}},{"$group":{"_id":{"id":"$_id"},"bestSubject":{"$last":"$exams.subject"}}},{"$match":{"bestSubject":"English"}},{"$project":{"_id":"$_id.id"}}]'
                    },
                    params: { resourceName: 'f_nested_schema' }
                };
                const mockRes = {
                    send: function (data) {
                        assert.equal(data.length, 2);
                        assert.notEqual(null, data.find(function (obj) {
                            return obj.forename === 'John';
                        }));
                        assert.notEqual(null, data.find(function (obj) {
                            return obj.forename === 'Jenny';
                        }));
                        done();
                    }
                };
                fngInstance.collectionGet()(mockReq, mockRes);
            });
            it('Should aggregate when the findFunc calls back with null, because it has nothing to restrict', function (done) {
                const options = fngInstance.getResource('f_nested_schema').options;
                const originalFindFunc = options.findFunc;
                options.findFunc = (_req, cb) => cb(null, null);
                const finish = (err) => {
                    options.findFunc = originalFindFunc;
                    done(err);
                };
                const mockReq = {
                    url: '/api/f_nested_schema',
                    query: { a: '[{"$match":{"surname":{"$exists":true}}},{"$project":{"_id":1}}]' },
                    params: { resourceName: 'f_nested_schema' }
                };
                const mockRes = {
                    status: () => mockRes,
                    send: function (data) {
                        try {
                            assert(Array.isArray(data) && data.length > 0, 'should have returned the aggregated records');
                            finish();
                        } catch (e) {
                            finish(e);
                        }
                    }
                };
                fngInstance.collectionGet()(mockReq, mockRes);
            });
            it('Should combine aggregation and filtering', function (done) {
                const mockReq = {
                    url: '/api/f_nested_schema',
                    query: {
                        f: '{"_id":"51c583d5b5c51226db418f15"}',
                        a: '[{"$unwind":"$exams"},{"$sort":{"exams.score":1}},' +
                            '{"$group":{"_id":{"id":"$_id"},"bestSubject":{"$last":"$exams.subject"}}},{"$match":{"bestSubject":"English"}},' +
                            '{"$project":{"_id":"$_id.id"}}]'
                    },
                    params: { resourceName: 'f_nested_schema' }
                };
                const mockRes = {
                    send: function (data) {
                        assert.equal(data.length, 1);
                        assert.equal(data[0].forename, 'John');
                        done();
                    }
                };
                fngInstance.collectionGet()(mockReq, mockRes);
            });
        });
    });
    describe('List API', function () {
        it('returns explicit list fields', function (done) {
            const mockReq = {
                url: '/api/c_subdoc_example/519aaaaab320153869b175e0/list',
                params: { resourceName: 'c_subdoc_example', id: '519aaaaab320153869b175e0' }
            };
            const mockRes = {
                send: function (data) {
                    assert.equal(data.list, 'Anderson John');
                    done();
                }
            };
            fngInstance.entityList()(mockReq, mockRes);
        });
        it('returns hidden list fields', function (done) {
            const mockReq = {
                url: '/api/b_using_options/519a6075b320153869b175e0/list',
                params: { resourceName: 'b_using_options', id: '519a6075b320153869b175e0' }
            };
            const mockRes = {
                send: function (data) {
                    assert.equal(data.list, 'IsAccepted1 John true 89');
                    done();
                }
            };
            fngInstance.entityList()(mockReq, mockRes);
        });
        it('returns first string field if no explicit list fields', function (done) {
            const mockReq = {
                url: '/api/a_unadorned_mongoose/519a6075b320153869b17599/list',
                params: { resourceName: 'a_unadorned_mongoose', id: '519a6075b320153869b17599' }
            };
            const mockRes = {
                send: function (data) {
                    assert.equal(data.list, 'TestPerson1');
                    done();
                }
            };
            fngInstance.entityList()(mockReq, mockRes);
        });
        it('returns looked up fields', function () {
        });
        it('handles list items in search', function () {
        });
    });
    describe('mongoose collection name API', function () {
        it('returns models', function () {
            const mockReq = {};
            const mockRes = {
                send: function (models) {
                    assert.equal(models.length, 11);
                    assert(_.find(models, function (resource) {
                        return resource.resourceName === 'b_using_options';
                    }).options.hide.indexOf('login') > -1, 'must send login as a hidden field');
                }
            };
            fngInstance.models()(mockReq, mockRes);
        });
        it('returns straight schema', function (done) {
            const mockReq = { params: { resourceName: 'a_unadorned_mongoose' } };
            const mockRes = {
                send: function (schema) {
                    let keys = Object.keys(schema);
                    assert.equal(keys.length, 8);
                    assert.equal(schema[keys[0]].path, 'surname');
                    assert.equal(schema[keys[1]].path, 'forename');
                    assert.equal(schema[keys[2]].path, 'phone');
                    assert.equal(schema[keys[3]].path, 'weight');
                    assert.equal(schema[keys[4]].path, 'eyeColour');
                    assert.equal(schema[keys[5]].path, 'dateOfBirth');
                    assert.equal(schema[keys[6]].path, 'accepted');
                    assert.equal(schema[keys[7]].path, '_id');
                    done();
                }
            };
            fngInstance.schema()(mockReq, mockRes);
        });
    });
    describe('Report API', function () {
        it('handles pipeline request', function (done) {
            const mockReq = {
                url: '/report/g_conditional_fields',
                query: { r: '{"pipeline":{"$group":{"_id":"x","count":{"$sum":1}}}}' },
                params: { resourceName: 'g_conditional_fields' }
            };
            const mockRes = {
                send: function (data) {
                    assert.equal(data.report.length, 1);
                    assert.deepEqual(data.report[0], { _id: 'x', count: 17 });
                    done();
                }
            };
            fngInstance.report()(mockReq, mockRes);
        });
        describe('pipeline sanitising', function () {
            // bs (the B model) has a findFunc that only allows accepted records (2 of the 3), and secure fields
            // send runs inside fng's promise chain, so pass assertion failures to done rather than letting them be swallowed
            function runReport(resourceName, pipeline, send, done) {
                fngInstance.report()(
                    { url: '/report/' + resourceName, query: { r: JSON.stringify(pipeline) }, params: { resourceName } },
                    {
                        send: (data) => {
                            try {
                                send(data);
                            } catch (e) {
                                done(new Error(e.message + ' - report was ' + JSON.stringify(data)));
                            }
                        },
                    }
                );
            }
            it('applies the findFunc of a collection looked up inside a $facet', function (done) {
                runReport('g_conditional_fields', [{ $limit: 1 }, { $facet: { x: [{ $lookup: { from: 'bs', let: {}, pipeline: [], as: 'b' } }, { $unwind: '$b' }] } }], function (data) {
                    const found = data.report[0].x;
                    assert.equal(found.length, 2);
                    assert(found.every((f) => f.b.accepted === true && f.b.passwordHash === undefined));
                    done();
                }, done);
            });
            it('treats a date in a range on _id in a $match as the time the document was created', function (done) {
                runReport('g_conditional_fields', [{ $match: { _id: { $gte: '2000-01-01T00:00:00.000Z', $lt: '2999-01-01T00:00:00.000Z' } } }, { $count: 'n' }], function (all) {
                    assert(all.report[0].n > 0);
                    runReport('g_conditional_fields', [{ $match: { _id: { $gte: '2999-01-01T00:00:00.000Z' } } }, { $count: 'n' }], function (none) {
                        assert.equal(none.report.length, 0);
                        done();
                    }, done);
                }, done);
            });
            it('leaves dates in a $group _id as dates', function (done) {
                runReport('g_conditional_fields', [{ $limit: 1 }, { $group: { _id: { $max: ['2000-01-01T00:00:00.000Z', '$_id'] } } }], function (data) {
                    // An ObjectId sorts before any Date, so a Date comes back only if it was left as one
                    assert(data.report[0]._id instanceof Date);
                    done();
                }, done);
            });
            it('applies the findFunc inside a $lookup pipeline that projects away the fields it selects on', function (done) {
                runReport('g_conditional_fields', [{ $limit: 1 }, { $lookup: { from: 'bs', let: {}, pipeline: [{ $project: { surname: 1 } }], as: 'b' } }, { $unwind: '$b' }], function (data) {
                    assert.equal(data.report.length, 2);
                    assert(data.report.every((r) => r.b.accepted === undefined && r.b.surname !== undefined));
                    done();
                }, done);
            });
            it('rejects a $lookup inside a $facet that could bypass the findFunc', function (done) {
                runReport('g_conditional_fields', [{ $limit: 1 }, { $facet: { x: [{ $lookup: { from: 'bs', let: {}, pipeline: [], as: 'b' } }] } }], function (data) {
                    assert.equal(data.success, false);
                    done();
                }, done);
            });
            it('applies the findFunc of the collection in a $unionWith', function (done) {
                runReport('g_conditional_fields', [{ $match: { _id: null } }, { $unionWith: { coll: 'bs', pipeline: [] } }], function (data) {
                    assert.equal(data.report.length, 2);
                    assert(data.report.every((r) => r.accepted === true && r.passwordHash === undefined));
                    done();
                }, done);
            });
            it('prefixes a looked-up findFunc inside its logical operators', function () {
                const query = { a: 1, $or: [{ b: 2 }, { $and: [{ c: { $in: [3] } }] }], $comment: 'x' };
                assert.deepEqual(fngInstance.prefixQuery(query, 'look'), {
                    'look.a': 1,
                    $or: [{ 'look.b': 2 }, { $and: [{ 'look.c': { $in: [3] } }] }],
                    $comment: 'x'
                });
                assert.deepEqual(query.a, 1, 'must not change the findFunc query');
            });
            it('refuses to prefix a looked-up findFunc it cannot apply to the lookup', function () {
                assert.throws(() => fngInstance.prefixQuery({ $expr: { $eq: ['$a', 1] } }, 'look'), /\$expr/);
            });
            it('rejects $where', function (done) {
                runReport('g_conditional_fields', [{ $match: { $where: 'true' } }], function (data) {
                    assert.equal(data.success, false);
                    assert(data.error.includes('$where'));
                    done();
                }, done);
            });
            it('rejects $function nested in an expression', function (done) {
                runReport('g_conditional_fields', [{ $addFields: { x: { $function: { body: 'function() {return 1}', args: [], lang: 'js' } } } }], function (data) {
                    assert.equal(data.success, false);
                    assert(data.error.includes('$function'));
                    done();
                }, done);
            });
            it('does not let a stage before a $match copy a hidden field', function (done) {
                runReport('b_using_options', [{ $addFields: { copy: '$passwordHash' } }, { $match: {} }], function (data) {
                    assert.equal(data.report.length, 2);
                    assert(data.report.every((r) => r.copy === undefined && r.passwordHash === undefined));
                    done();
                }, done);
            });
            it('still allows a leading $match to select on a hidden field', function (done) {
                runReport('b_using_options', [{ $match: { passwordHash: { $exists: true } } }, { $count: 'n' }], function (data) {
                    assert.deepEqual(data.report, [{ n: 2 }]);
                    done();
                }, done);
            });
        });
        it('handles complex pipeline request', function (done) {
            const mockReq = {
                url: 'report/e_referencing_another_collection',
                query: {
                    r: '{"pipeline":[{"$group":{"_id":"$teacher","count":{"$' +
                        'sum":1}}}],"title":"Class Sizes","columnDefs":[{"field":"_id","displayName":"Teacher"},{"field":"' +
                        'count","displayName":"Number in Class"}],"columnTranslations":[{"field":"_id","ref":"b_using_options"}]}'
                },
                params: { resourceName: 'e_referencing_another_collection' }
            };
            const mockRes = {
                send: function (data) {
                    assert.equal(data.report.length, 1);
                    assert.deepEqual(data.report[0], { _id: 'IsAccepted2 Johan true 89', count: 1 });
                    done();
                }
            };
            fngInstance.report()(mockReq, mockRes);
        });
        it('looks up schema and does a simple translate', function (done) {
            const mockReq = {
                url: 'report/g_conditional_fields/breakdownbysex',
                params: {
                    resourceName: 'g_conditional_fields',
                    reportName: 'breakdownbysex'
                }
            };
            const mockRes = {
                send: function (data) {
                    assert.equal(data.report.length, 2);
                    assert.deepEqual(data.report[0], { _id: 'Female', count: 11 });
                    assert.deepEqual(data.report[1], { _id: 'Male', count: 6 });
                    done();
                }
            };
            fngInstance.report()(mockReq, mockRes);
        });
        it('supports two reference lookups', function (done) {
            const reportSpec = {
                'pipeline': [{ '$project': { 'surname': 1, 'forename': 1, 'teacher': 1, 'mentor': 1 } }],
                'title': 'Class Sizes',
                'columnTranslations': [{ 'field': 'teacher', 'ref': 'b_using_options' }, { 'field': 'mentor', 'ref': 'c_subdoc_example' }]
            };
            const mockReq = {
                url: 'report/e_referencing_another_collection',
                query: { r: JSON.stringify(reportSpec) },
                params: { resourceName: 'e_referencing_another_collection' }
            };
            const mockRes = {
                send: function (data) {
                    assert.equal(data.report.length, 1);
                    assert.equal(data.report[0].surname, 'Smith');
                    assert.equal(data.report[0].forename, 'John');
                    assert.equal(data.report[0].teacher, 'IsAccepted2 Johan true 89');
                    assert.equal(data.report[0].mentor, 'Anderson John');
                    done();
                }
            };
            fngInstance.report()(mockReq, mockRes);
        });
        it('supports functions in column translate', function (done) {
            const mockReq = {
                url: 'report/g_conditional_fields/functiondemo',
                params: {
                    resourceName: 'g_conditional_fields',
                    reportName: 'functiondemo'
                }
            };
            const mockRes = {
                send: function (data) {
                    assert.equal(data.report.length, 2);
                    assert.deepEqual(data.report[0], { _id: 'Female', count: 11, functionResult: 21 });
                    assert.deepEqual(data.report[1], { _id: 'Male', count: 6, functionResult: 16 });
                    done();
                }
            };
            fngInstance.report()(mockReq, mockRes);
        });
        it('looks up schema and does a table lookup', function (done) {
            const mockReq = {
                url: 'report/e_referencing_another_collection/class-sizes',
                params: {
                    resourceName: 'e_referencing_another_collection',
                    reportName: 'class-sizes'
                }
            };
            const mockRes = {
                send: function (data) {
                    assert.equal(data.report.length, 1);
                    assert.deepEqual(data.report[0], { _id: 'IsAccepted2 Johan true 89', count: 1 });
                    done();
                }
            };
            fngInstance.report()(mockReq, mockRes);
        });
        it('handles invalid lookup table error', function (done) {
            const mockReq = {
                url: 'report/e_referencing_another_collection',
                query: {
                    r: '{"pipeline":[{"$group":{"' +
                        '_id":"$teacher","count":{"$sum":1}}}],"title":"Class Sizes","columnDefs' +
                        '":[{"field":"_id","displayName":"Teacher"},{"field":"count","displayName":"' +
                        'Number in Class"}],"columnTranslations":[{"field":"_id","ref":"b_usissng_options' +
                        '"}]}'
                },
                params: { resourceName: 'g_conditional_fields' }
            };
            const mockRes = {
                send: function (data) {
                    assert.equal(data.error, 'Invalid ref property of b_usissng_options in columnTranslations _id');
                    done();
                },
            };
            fngInstance.report()(mockReq, mockRes);
        });
        it('supports selection by text parameter', function (done) {
            const mockReq = {
                url: 'report/g_conditional_fields/totalforonesex',
                params: {
                    resourceName: 'g_conditional_fields',
                    reportName: 'totalforonesex'
                }
            };
            const mockRes = {
                send: function (data) {
                    assert.equal(data.report.length, 1);
                    assert.deepEqual(data.report[0], { _id: 'Male', count: 6 });
                    done();
                }
            };
            fngInstance.report()(mockReq, mockRes);
        });
        it('supports selection by query text parameter', function (done) {
            const mockReq = {
                query: { sex: 'F' },
                url: 'report/g_conditional_fields/totalforonesex',
                params: {
                    resourceName: 'g_conditional_fields',
                    reportName: 'totalforonesex'
                }
            };
            const mockRes = {
                send: function (data) {
                    assert.equal(data.report.length, 1);
                    assert.deepEqual(data.report[0], { _id: 'Female', count: 11 });
                    done();
                }
            };
            fngInstance.report()(mockReq, mockRes);
        });
        it('supports selection by numeric parameter', function (done) {
            const mockReq = {
                url: 'report/g_conditional_fields/selectbynumber',
                query: {
                    number_param: 11
                },
                params: {
                    resourceName: 'g_conditional_fields',
                    reportName: 'selectbynumber'
                }
            };
            const mockRes = {
                send: function (data) {
                    assert.equal(data.report.length, 1);
                    assert.deepEqual(data.report[0], { _id: 'F', count: 11 });
                    done();
                }
            };
            fngInstance.report()(mockReq, mockRes);
        });
        it('honours findfunc', function (done) {
            const mockReq = {
                url: 'report/b_using_options/allVisible',
                params: {
                    resourceName: 'b_using_options',
                    reportName: 'allVisible'
                }
            };
            const mockRes = {
                send: function (data) {
                    assert.equal(data.report.length, 1);
                    assert.deepEqual(data.report[0], { _id: true, count: 2 });
                    done();
                }
            };
            fngInstance.report()(mockReq, mockRes);
        });
        it('prevents access to secure fields', function (done) {
            const mockReq = {
                url: 'report/b_using_options',
                query: {
                    r: '[{"$project":{"passwordHash":true, "surname": true}}]'
                },
                params: {
                    resourceName: 'b_using_options'
                }
            };
            const mockRes = {
                send: function (data) {
                    assert.equal(data.report.length, 2);
                    assert.strictEqual(typeof data.report[0].passwordHash, "undefined");
                    assert.notStrictEqual(typeof data.report[0].surname, "undefined");
                    assert.strictEqual(typeof data.report[1].passwordHash, "undefined");
                    assert.notStrictEqual(typeof data.report[1].surname, "undefined");
                    done();
                }
            };
            fngInstance.report()(mockReq, mockRes);
        });
        it('supports lookups where the list item is a lookup', function () {
        });
    });
    describe('replaceHiddenFields', function () {
        it('restores hidden nested Date and ObjectId fields', function () {
            const resetBy = new Date();
            const id = new mongoose.Types.ObjectId();
            const record = { sysUserData: { username: 'Gemma' } };
            fngInstance.replaceHiddenFields(record, {
                sysUserData: { passwordResetKey: 'abc', passwordResetBy: resetBy, secureRef: id }
            });
            assert.strictEqual(record.sysUserData.username, 'Gemma');
            assert.strictEqual(record.sysUserData.passwordResetKey, 'abc');
            assert.strictEqual(record.sysUserData.passwordResetBy, resetBy);
            assert.strictEqual(record.sysUserData.secureRef, id);
        });
    });
    describe('entityListAll text filter (q)', function () {
        it('filters case-insensitively across primary list field and respects findFunc', function (done) {
            const mockReq = {
                url: '/api/b_using_options/listAll?c=false&q=accepted2',
                query: { c: 'false', q: 'accepted2' },
                params: { resourceName: 'b_using_options' }
            };
            const mockRes = {
                status: function (code, err) { done(err || new Error('Unexpected status ' + code)); },
                send: function (data) {
                    assert.strictEqual(data.length, 1);
                    assert.strictEqual(data[0].surname, 'IsAccepted2');
                    done();
                }
            };
            fngInstance.entityListAll()(mockReq, mockRes);
        });
        it('matches text in secondary list fields', function (done) {
            const mockReq = {
                url: '/api/b_using_options/listAll?c=false&q=john',
                query: { c: 'false', q: 'john' },
                params: { resourceName: 'b_using_options' }
            };
            const mockRes = {
                status: function (code, err) { done(err || new Error('Unexpected status ' + code)); },
                send: function (data) {
                    assert.strictEqual(data.length, 1);
                    assert.strictEqual(data[0].forename, 'John');
                    done();
                }
            };
            fngInstance.entityListAll()(mockReq, mockRes);
        });
        it('still enforces findFunc when filtering', function (done) {
            const mockReq = {
                url: '/api/b_using_options/listAll?c=false&q=jones',
                query: { c: 'false', q: 'jones' },
                params: { resourceName: 'b_using_options' }
            };
            const mockRes = {
                status: function (code, err) { done(err || new Error('Unexpected status ' + code)); },
                send: function (data) {
                    assert.strictEqual(data.length, 0);
                    done();
                }
            };
            fngInstance.entityListAll()(mockReq, mockRes);
        });
    });
});
